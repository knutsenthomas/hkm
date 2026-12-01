// Use the same gift controls and checkout as the donations page.
import './stripe-checkout.js';
import './paypal-checkout.js';
import './donor-page.js';
import './vipps-recurring.js';

// Forsiden: den fjerde beløpsruten viser «Annet» når et av de faste beløpene er valgt.
const homeGiftForm = document.querySelector('.home-giving #donor-gift-form');
if (homeGiftForm) {
    const presets = homeGiftForm.querySelector('.donor-amount-presets');
    const amount = homeGiftForm.elements.amount;
    const lang = document.documentElement.lang?.slice(0, 2);
    presets.dataset.otherLabel = lang === 'en' ? 'Other' : lang === 'es' ? 'Otro' : 'Annet';
    const sync = () => presets.classList.toggle('is-preset',
        [...presets.querySelectorAll('[data-donor-amount]')].some(button => button.dataset.donorAmount === amount.value));
    amount.addEventListener('focus', () => amount.select());
    amount.addEventListener('input', sync);
    amount.addEventListener('change', sync);
    presets.addEventListener('click', () => setTimeout(sync));
    sync();
}
