/**
 * Fills the missing profile_setup and pwa keys in all non-EN language files
 * with proper translations (not English fallback).
 */
const fs = require("fs");
const path = require("path");

const MESSAGES_DIR = path.join(__dirname, "../messages");

const translations = {
  ar: {
    profile_setup: {
      title: "إعداد ملفك الشخصي",
      description: "اختر اسمًا حتى يتمكن أصدقاؤك من العثور عليك.",
      name_label: "الاسم",
      name_placeholder: "أدخل اسمك...",
      photo_optional: "الصورة (اختياري)",
      continue: "هيا بنا!",
      error_fallback: "حدث خطأ ما. حاول مجددًا.",
    },
    pwa: {
      title: "احصل على تطبيق Faro",
      description: "قم بالتثبيت للوصول الأسرع والتعلم دون اتصال.",
      install_button: "تثبيت",
      download_button: "تحميل",
      later: "ليس الآن",
      dismiss: "تجاهل",
    },
  },
  de: {
    profile_setup: {
      title: "Profil einrichten",
      description: "Wähle einen Namen, damit deine Freunde dich finden können.",
      name_label: "Name",
      name_placeholder: "Deinen Namen eingeben...",
      photo_optional: "Foto (optional)",
      continue: "LOS GEHT'S!",
      error_fallback: "Etwas ist schiefgelaufen. Versuche es erneut.",
    },
    pwa: {
      title: "Hol dir die Faro App",
      description: "Installieren für schnelleren Zugriff und Offline-Lernen.",
      install_button: "Installieren",
      download_button: "Herunterladen",
      later: "Nicht jetzt",
      dismiss: "Schließen",
    },
  },
  es: {
    profile_setup: {
      title: "Configura tu perfil",
      description: "Elige un nombre para que tus amigos puedan encontrarte.",
      name_label: "Nombre",
      name_placeholder: "Escribe tu nombre...",
      photo_optional: "Foto (opcional)",
      continue: "¡VAMOS!",
      error_fallback: "Algo salió mal. Inténtalo de nuevo.",
    },
    pwa: {
      title: "Obtén la app Faro",
      description: "Instala para un acceso más rápido y aprendizaje sin conexión.",
      install_button: "Instalar",
      download_button: "Descargar",
      later: "Ahora no",
      dismiss: "Descartar",
    },
  },
  fr: {
    profile_setup: {
      title: "Configurer ton profil",
      description: "Choisis un nom pour que tes amis puissent te trouver.",
      name_label: "Nom",
      name_placeholder: "Entre ton nom...",
      photo_optional: "Photo (facultatif)",
      continue: "C'EST PARTI !",
      error_fallback: "Une erreur est survenue. Réessaie.",
    },
    pwa: {
      title: "Obtenir l'app Faro",
      description: "Installe pour un accès plus rapide et l'apprentissage hors ligne.",
      install_button: "Installer",
      download_button: "Télécharger",
      later: "Pas maintenant",
      dismiss: "Ignorer",
    },
  },
  hi: {
    profile_setup: {
      title: "अपना प्रोफ़ाइल सेट करें",
      description: "एक नाम चुनें ताकि आपके दोस्त आपको खोज सकें।",
      name_label: "नाम",
      name_placeholder: "अपना नाम दर्ज करें...",
      photo_optional: "फ़ोटो (वैकल्पिक)",
      continue: "चलिए शुरू करें!",
      error_fallback: "कुछ गलत हो गया। फिर से कोशिश करें।",
    },
    pwa: {
      title: "Faro ऐप प्राप्त करें",
      description: "तेज़ पहुँच और ऑफ़लाइन सीखने के लिए इंस्टॉल करें।",
      install_button: "इंस्टॉल करें",
      download_button: "डाउनलोड करें",
      later: "अभी नहीं",
      dismiss: "बंद करें",
    },
  },
  it: {
    profile_setup: {
      title: "Configura il tuo profilo",
      description: "Scegli un nome in modo che i tuoi amici possano trovarti.",
      name_label: "Nome",
      name_placeholder: "Inserisci il tuo nome...",
      photo_optional: "Foto (opzionale)",
      continue: "ANDIAMO!",
      error_fallback: "Qualcosa è andato storto. Riprova.",
    },
    pwa: {
      title: "Scarica l'app Faro",
      description: "Installa per un accesso più rapido e l'apprendimento offline.",
      install_button: "Installa",
      download_button: "Scarica",
      later: "Non ora",
      dismiss: "Chiudi",
    },
  },
  ja: {
    profile_setup: {
      title: "プロフィールを設定",
      description: "友達があなたを見つけられるよう名前を選んでください。",
      name_label: "名前",
      name_placeholder: "名前を入力...",
      photo_optional: "写真（任意）",
      continue: "さあ始めよう！",
      error_fallback: "エラーが発生しました。もう一度お試しください。",
    },
    pwa: {
      title: "Faroアプリを入手",
      description: "より速いアクセスとオフライン学習のためにインストール。",
      install_button: "インストール",
      download_button: "ダウンロード",
      later: "後で",
      dismiss: "閉じる",
    },
  },
  uk: {
    profile_setup: {
      title: "Налаштуй профіль",
      description: "Обери ім'я, щоб друзі могли тебе знайти.",
      name_label: "Ім'я",
      name_placeholder: "Введи своє ім'я...",
      photo_optional: "Фото (необов'язково)",
      continue: "ПОЧИНАЄМО!",
      error_fallback: "Щось пішло не так. Спробуй ще раз.",
    },
    pwa: {
      title: "Отримай додаток Faro",
      description: "Встанови для швидшого доступу та навчання офлайн.",
      install_button: "Встановити",
      download_button: "Завантажити",
      later: "Не зараз",
      dismiss: "Закрити",
    },
  },
};

let totalFixed = 0;

for (const [lang, namespaces] of Object.entries(translations)) {
  const filePath = path.join(MESSAGES_DIR, `${lang}.json`);
  if (!fs.existsSync(filePath)) {
    console.warn(`Skipping ${lang}.json — not found`);
    continue;
  }

  const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  let changed = false;

  for (const [ns, keys] of Object.entries(namespaces)) {
    if (!data[ns]) data[ns] = {};
    for (const [key, value] of Object.entries(keys)) {
      if (!data[ns][key]) {
        data[ns][key] = value;
        changed = true;
        totalFixed++;
      }
    }
  }

  if (changed) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
    console.log(`✅ ${lang}.json updated`);
  } else {
    console.log(`⏭  ${lang}.json — already complete`);
  }
}

console.log(`\nDone! ${totalFixed} keys added across all languages.`);
