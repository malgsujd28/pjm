/* Pomiar: strona tylko wypycha zdarzenia do dataLayer.
   GTM decyduje (zależnie od zgód), czy i dokąd je wysłać.
   Do dataLayer NIGDY nie trafia imię, e-mail, telefon ani treść wiadomości. */
window.dataLayer = window.dataLayer || [];
function track(event, params) {
  window.dataLayer.push(Object.assign({ event: event }, params || {}));
}

/* 1. Kliknięcia CTA prowadzących do formularza.
   cta_id: nawigacja, naglowek, hero, program, faq, stopka */
document.querySelectorAll('[data-cta-id]').forEach(function (el) {
  el.addEventListener('click', function () {
    track('cta_click', {
      cta_id: el.dataset.ctaId,
      cta_text: el.textContent.replace(/[↗↓]/g, '').trim(),
      cta_target: 'zapis'
    });
  });
});

/* 2. Widoczność sekcji programu (oferty) – raz na odsłonę, przy 50% widoczności */
var offer = document.querySelector('[data-section-id]');
if (offer && 'IntersectionObserver' in window) {
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        track('section_view', { section_id: entry.target.dataset.sectionId });
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  io.observe(offer);
}

/* 3. Formularz: walidacja, form_start, generate_lead */
var form = document.getElementById('lead-form');
var success = document.getElementById('lead-success');
var FORM_ID = 'zapis_migamy';
var started = false;

if (form) {
  form.addEventListener('input', startOnce);
  form.addEventListener('change', startOnce);
  form.addEventListener('submit', onSubmit);
}

function startOnce() {
  if (started) return;
  started = true;
  track('form_start', { form_id: FORM_ID });
}

function setError(input, errId, msg) {
  document.getElementById(errId).textContent = msg || '';
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  return !msg;
}

function validate() {
  var f = form.elements;
  var email = f.email.value.trim();
  var phone = f.phone.value.trim();
  var phoneDigits = phone.replace(/\D/g, '');

  var checks = [
    [f.name, setError(f.name, 'f-name-err',
      f.name.value.trim().length < 2 ? 'Wpisz imię (co najmniej 2 znaki).' : '')],
    [f.email, setError(f.email, 'f-email-err',
      !email ? 'Wpisz adres e-mail.' :
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? 'Wpisz adres w formacie twoj@email.pl.' : '')],
    [f.phone, setError(f.phone, 'f-phone-err',
      phone && (!/^[+\d\s()-]+$/.test(phone) || phoneDigits.length < 9 || phoneDigits.length > 15)
        ? 'Wpisz poprawny numer (9–15 cyfr) albo zostaw pole puste.' : '')],
    [f.privacy, setError(f.privacy, 'f-privacy-err',
      f.privacy.checked ? '' : 'Potwierdź zapoznanie się z polityką prywatności.')]
  ];
  var firstBad = checks.find(function (c) { return !c[1]; });
  if (firstBad) firstBad[0].focus();
  return !firstBad;
}

function onSubmit(e) {
  e.preventDefault(); // brak wysyłki i brak danych w adresie URL
  if (!validate()) return;

  // Tylko parametry nieosobowe
  track('generate_lead', { form_id: FORM_ID });

  form.reset();
  form.hidden = true;
  success.hidden = false;
  success.focus();
}

/* 4. Zmiana zgód – działa po instalacji Cookiebot (spotkanie 3) */
var consentBtn = document.getElementById('consent-settings');
if (consentBtn) {
  consentBtn.addEventListener('click', function () {
    if (window.Cookiebot && typeof window.Cookiebot.renew === 'function') {
      window.Cookiebot.renew();
    } else {
      alert('Baner zgód nie jest jeszcze podłączony (CMP dodajemy na spotkaniu 3).');
    }
  });
}
