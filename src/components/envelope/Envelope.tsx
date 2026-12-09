
"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";

import InvitationCard from "../invitation-card/InvitationCard";
import styles from "./Envelope.module.css";

export default function Envelope() {
  const [aberto, setAberto] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [distanciaMaxima, setDistanciaMaxima] = useState(600);
  const [arrastando, setArrastando] = useState(false);

  const [nome, setNome] = useState("");
  const [resposta, setResposta] = useState("");
  const [website, setWebsite] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [mensagem, setMensagem] = useState("");

  const cartaoRef = useRef<HTMLDivElement>(null);
  const inicioArrasto = useRef(0);
  const progressoInicial = useRef(0);
  const arrastoAtivo = useRef(false);

  // Mede a altura real do cartão.
  useEffect(() => {
    const elemento = cartaoRef.current;

    if (!elemento) return;

    function atualizarAltura() {
      if (!elemento) return;

      const altura = elemento.getBoundingClientRect().height;
      setDistanciaMaxima(altura + 16);
    }

    const observador = new ResizeObserver(atualizarAltura);

    observador.observe(elemento);
    atualizarAltura();

    return () => observador.disconnect();
  }, []);

  function iniciarArrasto(event: PointerEvent<HTMLDivElement>) {
    if (!aberto) return;

    const alvo = event.target as HTMLElement;

    if (alvo.closest("textarea, input, button")) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    inicioArrasto.current = event.clientY;
    progressoInicial.current = progresso;

    arrastoAtivo.current = true;
    setArrastando(true);
  }

  function moverCartao(event: PointerEvent<HTMLDivElement>) {
    if (!arrastoAtivo.current) return;

    const distancia = inicioArrasto.current - event.clientY;

    const novoProgresso = Math.min(
      distanciaMaxima,
      Math.max(0, progressoInicial.current + distancia)
    );

    setProgresso(novoProgresso);
  }

  function terminarArrasto(event: PointerEvent<HTMLDivElement>) {
    if (!arrastoAtivo.current) return;

    arrastoAtivo.current = false;
    setArrastando(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  async function enviarResposta() {
    if (enviando || enviado) return;

    if (!nome.trim() || !resposta.trim()) {
      setMensagem("Preencha o seu nome e a sua resposta.");
      return;
    }

    setEnviando(true);
    setMensagem("");

    try {
      const response = await fetch("/api/resposta", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nome,
          resposta,
          website,
        }),
      });

      const resultado = await response.json();

      if (!response.ok) {
        throw new Error(
          resultado.message || "Não foi possível enviar a resposta."
        );
      }

      setEnviado(true);
      setMensagem("A sua resposta foi enviada com sucesso. Muito obrigado!");
    } catch (error) {
      setMensagem(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro. Tente novamente."
      );
    } finally {
      setEnviando(false);
    }
  }

  const cartaoRetirado = progresso >= distanciaMaxima - 1;

  return (
    <main className={styles.page}>
      <section className={styles.scene}>
        <p className={styles.eyebrow}>
          Albano & Josefina
        </p>

        <h1 className={styles.title}>
          Um convite especial
        </h1>

        <div
          className={`${styles.stage} ${
            aberto ? styles.stageOpen : ""
          }`}
        >
          <div className={styles.cardViewport}>
            <div
              ref={cartaoRef}
              className={`${styles.cardSlot} ${
                arrastando ? styles.dragging : ""
              }`}
              style={{
                transform: `translate3d(0, -${progresso}px, 0)`,
              }}
              onPointerDown={iniciarArrasto}
              onPointerMove={moverCartao}
              onPointerUp={terminarArrasto}
              onPointerCancel={terminarArrasto}
            >
              <InvitationCard />
            </div>
          </div>

          {!aberto && (
            <button
              type="button"
              className={styles.envelopeTrigger}
              onClick={() => setAberto(true)}
              aria-label="Abrir envelope do convite"
            />
          )}

          <div className={styles.envelope}>
            <span className={styles.back} />
            <span className={styles.sideLeft} />
            <span className={styles.sideRight} />
            <span className={styles.front} />
            <span className={styles.flap} />

            <span className={styles.seal}>
              <span>A</span>
              <span className={styles.ampersand}>&</span>
              <span>J</span>
            </span>
          </div>
        </div>

        <p className={styles.subtitle}>
          {!aberto
            ? "Um convite preparado especialmente para vocês."
            : cartaoRetirado
              ? "O nosso convite está aberto para vocês."
              : progresso > 0
                ? "Pode continuar a puxar ou voltar a ler."
                : "Puxe o cartão para cima para descobrir o convite."}
        </p>

        <section
          className={`${styles.response} ${
            cartaoRetirado ? styles.responseVisible : ""
          }`}
          aria-hidden={!cartaoRetirado}
        >
          <label htmlFor="nome">
            O seu nome
          </label>

          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Escreva o seu nome..."
            maxLength={100}
            autoComplete="name"
            tabIndex={cartaoRetirado ? 0 : -1}
            disabled={!cartaoRetirado || enviando || enviado}
          />

          <label htmlFor="resposta">
            A sua resposta
          </label>

          <textarea
            id="resposta"
            value={resposta}
            onChange={(event) => setResposta(event.target.value)}
            placeholder="Escreva aqui a sua resposta..."
            rows={5}
            maxLength={2000}
            tabIndex={cartaoRetirado ? 0 : -1}
            disabled={!cartaoRetirado || enviando || enviado}
          />

          {/* Campo invisível de protecção contra bots */}
          <div className={styles.honeypot} aria-hidden="true">
            <label htmlFor="website">Não preencher</label>
            <input
              id="website"
              type="text"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <button
            type="button"
            className={styles.submitButton}
            onClick={enviarResposta}
            disabled={!cartaoRetirado || enviando || enviado}
          >
            {enviando
              ? "A enviar..."
              : enviado
                ? "Resposta enviada"
                : "Enviar resposta"}
          </button>

          {mensagem && (
            <p
              className={`${styles.feedback} ${
                enviado ? styles.feedbackSuccess : ""
              }`}
              role="status"
              aria-live="polite"
            >
              {mensagem}
            </p>
          )}
        </section>
      </section>
    </main>
  );
}


