/* ============================================================
   migaMY – zachowanie strony
   Strona tylko dopisuje sygnały do lokalnej tablicy dataLayer.
   Sama tablica niczego nie wysyła do Google ani Meta – na spotkaniu 3
   odczyta ją GTM. Do dataLayer NIE trafiają wartości pól formularza.
   ============================================================ */
window.dataLayer = window.dataLayer || [];

var FORM_ID = 'lead-form';

/* ---------- 1. cta_click – raz na rzeczywiste kliknięcie CTA ---------- */
document.querySelectorAll('[data-cta-location]').forEach(function (cta) {
  cta.addEventListener('click', function () {
    window.dataLayer.push({
      event: 'cta_click',
      cta_location: cta.dataset.ctaLocation
    });
  });
});

/* ---------- 2. Formularz ---------- */
var form = document.getElementById(FORM_ID);
var submitBtn = document.getElementById('lead-submit');
var successMsg = document.getElementById('lead-success');
var formStarted = false;   // form_start najwyżej raz na wyświetlenie strony
var leadDone = false;      // lead_success najwyżej raz na wyświetlenie strony

if (form) {
  /* form_start – pierwsza zmiana wartości dowolnego pola */
  form.addEventListener('input', markStart);
  form.addEventListener('change', markStart);

  form.addEventListener('submit', function (e) {
    // Zatrzymuje domyślną wysyłkę: brak żądania do serwera
    // i brak wartości pól w adresie URL.
    e.preventDefault();

    // Blokada podwójnego sukcesu (np. szybkie podwójne kliknięcie)
    if (leadDone) return;

    // KROK A – WALIDACJA. Przy błędzie kończymy tutaj: brak sukcesu i brak sygnału.
    if (!validate()) return;

    // KROK B – POTWIERDZONY (demonstracyjny) SUKCES.
    // W prawdziwym formularzu ten fragment byłby wywołany dopiero
    // po potwierdzeniu z serwera. Tu jawnie symulujemy sukces.
    leadDone = true;
    submitBtn.disabled = true;
    successMsg.hidden = false;
    successMsg.focus();

    // KROK C – SYGNAŁ. Tylko identyfikator formularza, bez wartości pól.
    window.dataLayer.push({
      event: 'lead_success',
      form_id: FORM_ID
    });
  });
}

function markStart() {
  if (formStarted) return;
  formStarted = true;
  window.dataLayer.push({ event: 'form_start', form_id: FORM_ID });
}

function setError(field, errId, msg) {
  document.getElementById(errId).textContent = msg || '';
  field.setAttribute('aria-invalid', msg ? 'true' : 'false');
  return !msg;
}

function validate() {
  var email = form.elements.email;
  var termin = form.elements.termin;
  var value = email.value.trim();

  var results = [
    [email, setError(email, 'f-email-err',
      !value ? 'Wpisz adres e-mail.' :
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? 'Wpisz adres w formacie nazwa@domena.pl, np. test@example.com.' : '')],
    [termin, setError(termin, 'f-termin-err',
      termin.value ? '' : 'Wybierz preferowany termin.')]
  ];

  var firstInvalid = results.find(function (r) { return !r[1]; });
  if (firstInvalid) firstInvalid[0].focus();   // fokus na pierwszym błędnym polu
  return !firstInvalid;
}

/* ---------- 3. Ustawienia prywatności i cofnięcie zgody (Cookiebot) ----------
   Przycisk otwiera ponownie baner Cookiebot. Po zapisaniu nowej decyzji
   porównujemy ją ze stanem sprzed decyzji. Jeżeli użytkownik COFNĄŁ wcześniej
   udzieloną kategorię, przeładowujemy stronę, żeby załadowane już biblioteki
   (GA4, Clarity, Meta Pixel) przestały działać. Udzielenie zgody nie wymaga
   przeładowania – tagi uruchomi reguła CE – consent update w GTM.

   Stan "przed decyzją" zapamiętujemy na trzy sposoby, bo Cookiebot (ładowany
   asynchronicznie przez GTM) może zgłosić pierwszą decyzję, zanim ten skrypt
   zacznie nasłuchiwać:
   a) gdy tylko obiekt Cookiebot ma już odczytaną decyzję (sprawdzanie co 200 ms),
   b) przy pierwszym zdarzeniu CookiebotOnConsentReady,
   c) tuż przed otwarciem banera przyciskiem "Ustawienia prywatności". */
var CONSENT_CATEGORIES = ['preferences', 'statistics', 'marketing'];
var previousConsent = null;   // stan znany przed nową decyzją

function cookiebotReady() {
  return !!(window.Cookiebot && window.Cookiebot.consent && window.Cookiebot.hasResponse);
}

function readConsent() {
  var c = (window.Cookiebot && window.Cookiebot.consent) || {};
  var state = {};
  CONSENT_CATEGORIES.forEach(function (k) { state[k] = c[k] === true; });
  return state;
}

function wasRevoked(before, after) {
  return CONSENT_CATEGORIES.some(function (k) { return before[k] && !after[k]; });
}

// a) zapamiętanie stanu, gdy Cookiebot jest gotowy (maks. ok. 10 s)
var baselineTries = 0;
var baselineTimer = setInterval(function () {
  baselineTries++;
  if (previousConsent === null && cookiebotReady()) previousConsent = readConsent();
  if (previousConsent !== null || baselineTries > 50) clearInterval(baselineTimer);
}, 200);

var consentBtn = document.getElementById('consent-settings');
if (consentBtn) {
  consentBtn.addEventListener('click', function () {
    if (window.Cookiebot && typeof window.Cookiebot.renew === 'function') {
      // c) stan tuż przed zmianą decyzji
      if (cookiebotReady()) previousConsent = readConsent();
      window.Cookiebot.renew();
    } else {
      alert('Baner zgód nie jest jeszcze dostępny. Odśwież stronę albo wyłącz bloker reklam.');
    }
  });
}

window.addEventListener('CookiebotOnConsentReady', function () {
  var current = readConsent();

  // b) pierwsze zdarzenie bez znanego wcześniej stanu tylko zapamiętuje stan.
  // Po przeładowaniu znów zaczynamy od zera, więc nie powstaje pętla odświeżania.
  if (previousConsent === null) {
    previousConsent = current;
    return;
  }

  if (wasRevoked(previousConsent, current)) {
    window.location.reload();
    return;
  }
  previousConsent = current;
});
