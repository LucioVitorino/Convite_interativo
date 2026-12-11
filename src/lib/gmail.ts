
import { google } from "googleapis";

interface DadosEmail {
  nome: string;
  resposta: string;
}

export async function enviarEmailResposta({
  nome,
  resposta,
}: DadosEmail) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const remetente = process.env.GMAIL_USER;

  // Três destinatários
  const destinatarioNoivo = process.env.EMAIL_DESTINO;
  const destinatarioDesenvolvedor =
    process.env.EMAIL_DESTINO_DESENVOLVEDOR;
  const destinatarioNoiva = process.env.EMAIL_DESTINO_NOIVA;

  if (
    !clientId ||
    !clientSecret ||
    !refreshToken ||
    !remetente ||
    !destinatarioNoivo ||
    !destinatarioDesenvolvedor ||
    !destinatarioNoiva
  ) {
    throw new Error(
      "Configuração da Gmail API ou dos destinatários incompleta."
    );
  }

  // Reunir os três destinatários
  const destinatarios = [
    destinatarioNoivo,
    destinatarioDesenvolvedor,
    destinatarioNoiva,
  ];

  // Criar o cliente OAuth2
  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret
  );

  // Associar a autorização já concedida
  oauth2Client.setCredentials({
    refresh_token: refreshToken,
  });

  // Criar o serviço Gmail
  const gmail = google.gmail({
    version: "v1",
    auth: oauth2Client,
  });

  // Preparar o conteúdo do e-mail
  const nomeSeguro = nome.replace(/[\r\n]/g, " ");
  const assunto = `Resposta ao convite - ${nomeSeguro}`;

  const corpo = [
    "Recebeste uma nova resposta ao convite de casamento.",
    "",
    `Nome: ${nome}`,
    "",
    "Resposta:",
    resposta,
  ].join("\n");

  // Codificar o assunto e o corpo em UTF-8
  const assuntoCodificado = Buffer.from(
    assunto,
    "utf-8"
  ).toString("base64");

  const corpoCodificado = Buffer.from(
    corpo,
    "utf-8"
  ).toString("base64");

  // Construir a mensagem MIME
  const mensagem = [
  `From: "Albano & Josefina" <${remetente}>`,
  `To: ${destinatarioNoivo}`,
  `Bcc: ${destinatarioDesenvolvedor}, ${destinatarioNoiva}`,
    `Subject: =?UTF-8?B?${assuntoCodificado}?=`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    corpoCodificado,
  ].join("\r\n");

  // Codificar a mensagem para o formato exigido pela Gmail API
  const mensagemCodificada = Buffer.from(
    mensagem,
    "utf-8"
  ).toString("base64url");

  // Enviar uma única mensagem aos três destinatários
  const resultado = await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw: mensagemCodificada,
    },
  });

  return resultado.data;
}
