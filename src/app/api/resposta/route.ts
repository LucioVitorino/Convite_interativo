
import { isIP } from "node:net";
import { rateLimitResposta } from "@/lib/ratelimit";
import { enviarEmailResposta } from "@/lib/gmail";

export async function POST(request: Request) {
  try {
    // Verificar a configuração da Gmail API.
    const configuracaoCompleta =
      process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_REDIRECT_URI &&
      process.env.GOOGLE_REFRESH_TOKEN &&
      process.env.GMAIL_USER &&
      process.env.EMAIL_DESTINO;

    if (!configuracaoCompleta) {
      console.error("Configuração da Gmail API incompleta.");

      return Response.json(
        { message: "O serviço de envio não está configurado." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const nome =
      typeof body?.nome === "string"
        ? body.nome.trim()
        : "";

    const resposta =
      typeof body?.resposta === "string"
        ? body.resposta.trim()
        : "";

    const website =
      typeof body?.website === "string"
        ? body.website
        : "";

    // Identifica preenchimentos automáticos do campo invisível.
    if (website) {
      return Response.json(
        { message: "Resposta recebida." },
        { status: 200 }
      );
    }

    // Validação do nome.
    if (!nome || nome.length > 100) {
      return Response.json(
        { message: "Introduza um nome válido." },
        { status: 400 }
      );
    }

    // Validação da resposta.
    if (!resposta || resposta.length > 2000) {
      return Response.json(
        { message: "Introduza uma resposta válida." },
        { status: 400 }
      );
    }

    // Identificação do endereço IP.
    // Identificação do endereço IP.
const cabecalhoIp = process.env.VERCEL
  ? request.headers.get("x-vercel-forwarded-for") ??
    request.headers.get("x-forwarded-for")
  : request.headers.get("x-forwarded-for") ??
    request.headers.get("x-real-ip");

const ipRecebido = cabecalhoIp?.split(",")[0]?.trim();

let ip: string;

if (ipRecebido && isIP(ipRecebido)) {
  ip = ipRecebido;
} else if (process.env.VERCEL) {
  console.error("Não foi possível identificar o IP do visitante.");

  return Response.json(
    { message: "Serviço temporariamente indisponível." },
    { status: 503 }
  );
} else {
  // Ambiente local de desenvolvimento.
  ip = "127.0.0.1";
}

    // Verificação do limite através do Upstash Redis.
    let limite;

    try {
      limite = await rateLimitResposta.limit(ip);
    } catch (error) {
      console.error("Erro ao comunicar com o Upstash:", error);

      return Response.json(
        {
          message:
            "O serviço está temporariamente indisponível. Tente novamente.",
        },
        { status: 503 }
      );
    }

    if (!limite.success) {
      const espera = Math.max(
        1,
        Math.ceil((limite.reset - Date.now()) / 1000)
      );

      return Response.json(
        {
          message:
            "Atingiu o limite de envios. Tente novamente mais tarde.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(espera),
          },
        }
      );
    }

    // Envio através da Gmail API.
    const resultado = await enviarEmailResposta({
      nome,
      resposta,
    });

    return Response.json(
      {
        message: "Resposta enviada com sucesso.",
        id: resultado.id,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao processar resposta:", error);

    return Response.json(
      {
        message:
          "Não foi possível enviar a resposta. Tente novamente.",
      },
      { status: 502 }
    );
  }
}
