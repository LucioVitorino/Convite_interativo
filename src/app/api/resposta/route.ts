
import { Resend } from "resend";

// Limite: 3 tentativas em cada janela de 10 minutos.
const LIMITE_ENVIO = 3;
const DURACAO_JANELA = 10 * 60 * 1000;

type RateLimitEntry = {
  tentativas: number;
  reiniciaEm: number;
};

// Armazenamento temporário em memória.
const registos = new Map<string, RateLimitEntry>();

function verificarLimite(ip: string) {
  const agora = Date.now();

  // Limpa registos expirados.
  for (const [chave, registo] of registos) {
    if (agora >= registo.reiniciaEm) {
      registos.delete(chave);
    }
  }

  const registo = registos.get(ip);

  if (!registo || agora >= registo.reiniciaEm) {
    registos.set(ip, {
      tentativas: 1,
      reiniciaEm: agora + DURACAO_JANELA,
    });

    return {
      permitido: true,
      espera: 0,
    };
  }

  if (registo.tentativas >= LIMITE_ENVIO) {
    return {
      permitido: false,
      espera: Math.ceil((registo.reiniciaEm - agora) / 1000),
    };
  }

  registo.tentativas++;

  return {
    permitido: true,
    espera: 0,
  };
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const emailDestino = process.env.EMAIL_DESTINO;

    if (!apiKey || !emailDestino) {
      console.error("Configuração do Resend incompleta.");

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
    const ip =
      request.headers
        .get("x-forwarded-for")
        ?.split(",")[0]
        ?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    // Verificação do limite de envios.
    const limite = verificarLimite(ip);

    if (!limite.permitido) {
      return Response.json(
        {
          message:
            "Atingiu o limite de envios. Tente novamente mais tarde.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(limite.espera),
          },
        }
      );
    }

    // Envio através do Resend.
    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from: "Albano & Josefina <onboarding@resend.dev>",
      to: [emailDestino],
      subject: `Resposta ao convite — ${nome}`,
      text: [
        "Recebeste uma nova resposta ao convite de casamento.",
        "",
        `Nome do convidado: ${nome}`,
        "",
        "Resposta:",
        resposta,
      ].join("\n"),
    });

    if (error) {
      console.error("Erro do Resend:", error);

      return Response.json(
        {
          message:
            "Não foi possível enviar a resposta. Tente novamente.",
        },
        { status: 502 }
      );
    }

    return Response.json(
      {
        message: "Resposta enviada com sucesso.",
        id: data?.id,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao processar resposta:", error);

    return Response.json(
      {
        message: "Ocorreu um erro inesperado. Tente novamente.",
      },
      { status: 500 }
    );
  }
}
