"use client";

import {
  Cookie,
  Copyright,
  ExternalLink,
  FileText,
  Scale,
  ShieldCheck
} from "lucide-react";

import { useLanguage } from "@/components/language-provider";
import {
  LEGAL_ADDRESS,
  LEGAL_CONTACT,
  LEGAL_CREATOR,
  LEGAL_REGISTRATION,
  LEGAL_REPOSITORY,
  LEGAL_UPDATED_AT,
  legalContactHref
} from "@/lib/legal";

const AEPD_RIGHTS = "https://www.aepd.es/derechos-y-deberes/ejerce-tus-derechos";
const AEPD_CLAIMS = "https://sedeagpd.gob.es/sede-electronica-web/";
const GDPR = "https://eur-lex.europa.eu/eli/reg/2016/679/oj";

export function LegalDisclosure() {
  const { t, date } = useLanguage();
  const updated = date(LEGAL_UPDATED_AT, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });

  return (
    <footer className="legal-card">
      <div className="legal-heading">
        <span className="settings-block-icon">
          <Scale size={19} />
        </span>
        <div>
          <h2>{t("Privacidad y condiciones", "Privacy and terms")}</h2>
        </div>
      </div>

      <div className="legal-summary">
        <Copyright size={18} />
        <p>
          <strong>© 2026 {LEGAL_CREATOR}</strong>
          <span>
            {t("Sin anuncios, sin analítica y sin venta de datos.", "No ads, no analytics, no selling your data.")}
          </span>
        </p>
      </div>

      <div className="legal-sections">
        <details>
          <summary>
            <FileText size={17} />
            <span>{t("Quién lo hace", "Who runs it")}</span>
          </summary>
          <div className="legal-copy">
            <p>
              {t("Tablazo lo hace y lo mantiene", "Tablazo is made and maintained by")} {LEGAL_CREATOR}.{" "}
              {t("Contacto:", "Contact:")}{" "}
              <a href={legalContactHref()} target="_blank" rel="noreferrer">
                {LEGAL_CONTACT} <ExternalLink size={13} />
              </a>
            </p>
            {LEGAL_ADDRESS ? <p>{t("Dirección:", "Address:")} {LEGAL_ADDRESS}</p> : null}
            {LEGAL_REGISTRATION ? <p>{t("Datos registrales o fiscales:", "Registration or tax details:")} {LEGAL_REGISTRATION}</p> : null}
            <h3>{t("Código y marca", "Code and brand")}</h3>
            <p>
              {t(
                "El código es público con una licencia no comercial. El nombre, el logo y los dibujos originales son de su autor. Puedes copiar el código según la licencia, pero no presentar tu copia como el Tablazo oficial.",
                "The code is public under a non-commercial licence. The name, logo and original artwork belong to their author. You can copy the code under the licence, but not present your copy as the official Tablazo."
              )}
            </p>
            <a href={`${LEGAL_REPOSITORY}/blob/main/LICENSE.md`} target="_blank" rel="noreferrer">
              {t("Ver la licencia", "Read the licence")} <ExternalLink size={13} />
            </a>
          </div>
        </details>

        <details>
          <summary>
            <ShieldCheck size={17} />
            <span>{t("Privacidad", "Privacy")}</span>
          </summary>
          <div className="legal-copy">
            <h3>{t("Responsable", "Data controller")}</h3>
            <p>
              {LEGAL_CREATOR}. {t("Para dudas o para ejercer tus derechos, escribe a", "For questions or to exercise your rights, contact")}{" "}
              <a href={legalContactHref()} target="_blank" rel="noreferrer">{LEGAL_CONTACT}</a>.{" "}
              {t(
                "Si ese canal es público, no pongas datos personales ahí: pide antes un contacto privado.",
                "If that channel is public, don't post personal data there: ask for a private contact first."
              )}
            </p>

            <h3>{t("Qué datos guardamos", "What we store")}</h3>
            <ul>
              <li>{t("Tu cuenta: email, nombre visible y foto de perfil.", "Your account: email, display name and profile photo.")}</li>
              <li>{t("Lo que haces en la app: grupos, códigos de invitación, tablas, registros, puntos y fechas.", "What you do in the app: groups, invite codes, tables, entries, points and dates.")}</li>
              <li>{t("Lo que subes: descripciones, dibujos, portadas y fotos de evidencia.", "What you upload: descriptions, drawings, covers and evidence photos.")}</li>
              <li>{t("Si activas los avisos, la suscripción push de tu navegador.", "If you turn on notifications, your browser's push subscription.")}</li>
              <li>{t("Lo técnico imprescindible para la sesión, la seguridad y el idioma.", "The technical minimum for your session, security and language.")}</li>
            </ul>

            <h3>{t("Para qué y con qué base", "Why, and on what legal basis")}</h3>
            <ul>
              <li>{t("Para que la app funcione (cuenta, grupos, tablas, ranking): porque tú lo pides al usarla.", "To run the app (account, groups, tables, leaderboard): because you ask for it by using it.")}</li>
              <li>{t("Para mandarte avisos al móvil: tu consentimiento. Lo retiras desde Ajustes cuando quieras.", "To send notifications to your device: your consent. You can withdraw it in Settings at any time.")}</li>
              <li>{t("Para proteger cuentas y arreglar fallos: interés legítimo en que el servicio sea seguro.", "To protect accounts and fix bugs: legitimate interest in keeping the service secure.")}</li>
              <li>{t("Para cumplir la ley si una autoridad lo pide: obligación legal.", "To comply with the law if an authority requires it: legal obligation.")}</li>
            </ul>

            <h3>{t("Quién lo ve y dónde está", "Who sees it and where it lives")}</h3>
            <p>
              {t(
                "Solo los miembros de cada grupo ven sus perfiles, tablas y registros. Las fotos de evidencia se abren con enlaces que caducan. Los datos están en Supabase (cuenta, base de datos y archivos) y la web se sirve desde Netlify. Estos proveedores pueden tratar datos fuera de España, con sus propias garantías.",
                "Only members of a group can see its profiles, tables and entries. Evidence photos open through links that expire. Data lives on Supabase (accounts, database and files) and the site is served by Netlify. These providers may process data outside Spain under their own safeguards."
              )}
            </p>

            <h3>{t("Cuánto tiempo", "How long")}</h3>
            <p>
              {t(
                "Mientras tu cuenta o tu grupo existan, para que el historial siga ahí. La suscripción push dura hasta que la desactives o caduque. Las copias de seguridad y los registros de seguridad se guardan el tiempo técnico o legal necesario. Puedes borrar tu cuenta desde Perfil: se eliminan tu acceso, tu email, tu foto y tus avisos. Tu nombre se mantiene, tachado, en los registros que compartías con otras personas, para que sus puntos no cambien; si quieres que también lo quitemos, pídelo por el canal de contacto.",
                "As long as your account or group exists, so the history stays. The push subscription lasts until you turn it off or it expires. Backups and security logs are kept for as long as technically or legally needed. You can delete your account from Profile: your sign-in, email, photo and notifications are removed. Your name stays, struck through, in entries you shared with other people so their points don't change; if you want it removed too, ask through the contact channel."
              )}
            </p>

            <h3>{t("Tus derechos", "Your rights")}</h3>
            <p>
              {t(
                "Puedes pedir acceso, corrección, borrado, oposición, limitación y portabilidad de tus datos, y retirar cualquier consentimiento. El ranking solo suma puntos con reglas visibles; no toma decisiones con efectos legales. Si no te damos respuesta, puedes reclamar ante la Agencia Española de Protección de Datos.",
                "You can ask for access, correction, deletion, objection, restriction and portability of your data, and withdraw any consent. The leaderboard only adds up points with visible rules; it makes no decisions with legal effects. If we don't answer, you can complain to the Spanish Data Protection Agency (AEPD)."
              )}
            </p>
            <div className="legal-links">
              <a href={AEPD_RIGHTS} target="_blank" rel="noreferrer">AEPD · {t("Derechos", "Rights")} <ExternalLink size={13} /></a>
              <a href={AEPD_CLAIMS} target="_blank" rel="noreferrer">AEPD · {t("Reclamaciones", "Complaints")} <ExternalLink size={13} /></a>
              <a href={GDPR} target="_blank" rel="noreferrer">RGPD / GDPR <ExternalLink size={13} /></a>
            </div>
          </div>
        </details>

        <details>
          <summary>
            <Cookie size={17} />
            <span>{t("Cookies", "Cookies")}</span>
          </summary>
          <div className="legal-copy">
            <p>
              {t(
                "Solo las necesarias: la de sesión (para que sigas dentro), la del idioma, el estado de los avisos guardado en tu navegador y una caché para que la app abra sin conexión. Nada de publicidad ni analítica, por eso no hay banner de cookies. Si eso cambia algún día, te lo preguntaremos antes.",
                "Only the necessary ones: the session cookie (to keep you signed in), your language, notification status stored in your browser, and a cache so the app opens offline. No advertising or analytics, which is why there's no cookie banner. If that ever changes, we'll ask you first."
              )}
            </p>
          </div>
        </details>

        <details>
          <summary>
            <Scale size={17} />
            <span>{t("Condiciones de uso", "Terms of use")}</span>
          </summary>
          <div className="legal-copy">
            <ul>
              <li>{t("Tablazo es para jugar entre amigos. No gestiona apuestas con dinero ni da por buenos resultados reales.", "Tablazo is for playing among friends. It doesn't handle money bets or certify real-world results.")}</li>
              <li>{t("Si eres menor, necesitas permiso de tus padres o tutores cuando la ley lo pida.", "If you're a minor, you need permission from a parent or guardian where the law requires it.")}</li>
              <li>{t("Lo que subes es responsabilidad tuya. Necesitas permiso para usar fotos y nombres de otras personas. Nada ilegal, ofensivo ni datos sensibles.", "You're responsible for what you upload. You need permission to use other people's photos and names. Nothing illegal, abusive or sensitive.")}</li>
              <li>{t("Cuida tu contraseña y pasa el código del grupo solo a quien tenga que entrar. Quien creó el grupo puede cambiarlo.", "Look after your password and only share the group code with people who should join. The group's creator can change it.")}</li>
              <li>{t("La app se ofrece tal cual, sin garantía de que esté siempre disponible. Dentro de la app, manda lo que digan las reglas de cada tabla y su cierre.", "The app is provided as is, with no guarantee it's always available. Inside the app, each table's rules and its closing decide the result.")}</li>
              <li>{t("Podemos bloquear el acceso a quien abuse del servicio o si la ley lo exige. Si cambian estas condiciones, cambiará la fecha de abajo.", "We may block access for abuse or where the law requires it. If these terms change, the date below changes too.")}</li>
            </ul>
            <p>{t("Se aplica la ley española, sin quitarte los derechos de consumidor que tengas donde vives.", "Spanish law applies, without removing any consumer rights you have where you live.")}</p>
          </div>
        </details>
      </div>

      <small className="legal-updated">
        {t("Última actualización", "Last updated")}: {updated}
      </small>
    </footer>
  );
}
