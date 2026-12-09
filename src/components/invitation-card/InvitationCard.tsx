
import Image from "next/image";
import styles from "./InvitationCard.module.css";

export default function InvitationCard() {
  return (
    <article className={styles.card}>
      <div className={styles.invitation}>
        <Image
          src="/images/convite-original.jpeg"
          alt="Convite original de casamento de Albano e Josefina"
          width={848}
          height={1264}
          priority
          sizes="(max-width: 600px) 92vw, 390px"
          className={styles.invitationImage}
          draggable={false}
        />
      </div>
    </article>
  );
}
