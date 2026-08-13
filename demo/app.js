const button = document.querySelector('#open-ticket');
const messages = document.querySelector('#messages');
const steps = [...document.querySelectorAll('ol li')];
let stage = 0;

const advance = () => {
  stage += 1;
  steps.forEach((step, index) => step.classList.toggle('current', index === Math.min(stage, 3)));
  if (stage === 1) {
    document.querySelector('#ticket-channel').classList.remove('hidden');
    document.querySelector('#channel-name').textContent = '# ticket-00001';
    document.querySelector('#composer-channel').textContent = 'ticket-00001';
    document.querySelector('#state').textContent = 'PRIVATE';
    messages.innerHTML = '<div class="system">Welcome to <b>#ticket-00001</b></div><div class="bot"><i>TB</i><p><strong>TicketBot <small>BOT</small></strong><br>Ticket opened for @alex. Please describe your issue and our team will help you.</p></div><div class="user"><i>A</i><p><strong>alex</strong><br>I need help configuring the integration.</p></div>';
    button.textContent = 'Continue as support';
    messages.append(button);
  } else if (stage === 2) {
    messages.insertAdjacentHTML('beforeend', '<div class="bot support"><i>S</i><p><strong>sam · Support</strong><br>Sure — let’s verify the bot permissions first.</p></div>');
    button.textContent = 'Close ticket as admin';
  } else {
    messages.insertAdjacentHTML('beforeend', '<div class="system closed">Ticket closed by sam · Transcript preserved in the audit log.</div>');
    document.querySelector('#state').textContent = 'CLOSED';
    button.remove();
  }
};
button.addEventListener('click', advance);
