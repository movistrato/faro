/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");

const MESSAGES_DIR = path.join(__dirname, "../messages");

const helpKeys = {
  pt: {
    help_center_title: "Central de Ajuda e Suporte",
    help_center_desc: "Envia pedidos de suporte, reporta problemas ou tira dúvidas com a nossa equipa.",
    open_ticket: "Abrir Suporte"
  },
  en: {
    help_center_title: "Help & Support Center",
    help_center_desc: "Submit support requests, report issues, or ask questions to our team.",
    open_ticket: "Open Support"
  },
  es: {
    help_center_title: "Centro de Ayuda y Soporte",
    help_center_desc: "Envía solicitudes de soporte, reporta problemas o realiza preguntas a nuestro equipo.",
    open_ticket: "Abrir Soporte"
  },
  de: {
    help_center_title: "Hilfe & Support-Center",
    help_center_desc: "Sende Support-Anfragen, melde Probleme oder stelle Fragen an unser Team.",
    open_ticket: "Support öffnen"
  },
  fr: {
    help_center_title: "Centre d'aide et support",
    help_center_desc: "Envoie des demandes d'assistance, signale des problèmes ou pose des questions à notre équipe.",
    open_ticket: "Ouvrir le support"
  },
  it: {
    help_center_title: "Centro di Assistenza e Supporto",
    help_center_desc: "Invia richieste di supporto, segnala problemi o fai domande al nostro team.",
    open_ticket: "Apri Supporto"
  },
  ar: {
    help_center_title: "مركز المساعدة والدعم",
    help_center_desc: "أرسل طلبات الدعم، أبلغ عن المشاكل، أو اطرح أسئلة على فريقنا.",
    open_ticket: "فتح الدعم"
  },
  hi: {
    help_center_title: "सहायता और सहायता केंद्र",
    help_center_desc: "सहायता अनुरोध भेजें, समस्याओं की रिपोर्ट करें या हमारी टीम से प्रश्न पूछें।",
    open_ticket: "सहायता खोलें"
  },
  ja: {
    help_center_title: "ヘルプ＆サポートセンター",
    help_center_desc: "サポートリクエストの送信、問題の報告、チームへの質問を行えます。",
    open_ticket: "サポートを開く"
  },
  uk: {
    help_center_title: "Центр допомоги та підтримки",
    help_center_desc: "Надсилайте запити на підтримку, повідомляйте про проблеми або ставте запитання нашій команді.",
    open_ticket: "Відкрити підтримку"
  }
};

for (const [lang, keys] of Object.entries(helpKeys)) {
  const filePath = path.join(MESSAGES_DIR, `${lang}.json`);
  if (!fs.existsSync(filePath)) continue;

  const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  if (!data.settings) data.settings = {};

  Object.assign(data.settings, keys);

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf-8");
  console.log(`✅ Updated ${lang}.json with help_center settings keys`);
}

console.log("\nDone adding help_center keys!");
