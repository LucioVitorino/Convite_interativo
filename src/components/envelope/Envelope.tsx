
"use client";

import { useState } from "react";
import styles from "./Envelope.module.css";

export default function Envelope() {
  const [aberto, setAberto] = useState(false);

  function abrirEnvelope() {
    setAberto(true);
  }

  return (
    <main className={styles.page}>
      <section
        className={styles.scene}
        aria-label="Envelope do convite de casamento"
      >
        <p className={styles.eyebrow}>
          Albano & Josefina
        </p>

        <h1 className={styles.title}>
          Um convite especial
        </h1>

        <button
          type="button"
          className={`${styles.envelope} ${
            aberto ? styles.open : ""
          }`}
          onClick={abrirEnvelope}
          aria-label={
            aberto
              ? "Envelope aberto"
              : "Abrir envelope do convite"
          }
          aria-expanded={aberto}
        >
          {/* Parte traseira */}
          <span className={styles.back} />

          {/* Cartão que sai do envelope */}
          <span
            className={styles.card}
            aria-hidden="true"
          />

          {/* Aba superior */}
          <span className={styles.flap} />

          {/* Dobras laterais */}
          <span className={styles.sideLeft} />

          <span className={styles.sideRight} />

          {/* Parte frontal */}
          <span className={styles.front} />

          {/* Selo */}
          <span className={styles.seal}>
            <span>A</span>
            <span className={styles.ampersand}>&</span>
            <span>J</span>
          </span>
        </button>

        <p className={styles.subtitle}>
          {aberto
            ? "O envelope foi aberto."
            : "Um convite preparado especialmente para vocês."}
        </p>
      </section>
    </main>
  );
}
