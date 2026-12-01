/* Integração com o Messenger nativo. Não inicia nem envia mensagens automaticamente. */
(() => {
  'use strict';

  const LOAD_TIMEOUT_MS = 15000;
  let ready = false;
  let opening = false;
  let timedOut = false;
  let buttons = [];
  let status;
  let loadTimer;

  function render(message) {
    buttons.forEach((button) => { button.disabled = !ready || opening; });
    if (status) status.textContent = message;
  }

  function openMessenger() {
    if (!ready || opening) return;
    opening = true;
    render('Abrindo o atendimento…');

    // Evita chamadas concorrentes e libera o botão caso o SDK não responda.
    const commandTimer = window.setTimeout(() => {
      finish('O atendimento demorou a abrir. Tente novamente.');
    }, LOAD_TIMEOUT_MS);
    let settled = false;

    function finish(message, error) {
      if (settled) return;
      settled = true;
      window.clearTimeout(commandTimer);
      opening = false;
      if (error) console.warn('[Messenger] Falha ao abrir:', error);
      render(message);
    }

    try {
      window.Genesys('command', 'Messenger.open', {},
        () => finish('Canal de atendimento disponível.'),
        (error) => finish('Não foi possível abrir o chat. Tente novamente ou use o ícone do Messenger.', error)
      );
    } catch (error) {
      finish('Não foi possível abrir o chat. Tente novamente.', error);
    }
  }

  function initializeControls() {
    buttons = [...document.querySelectorAll('[data-messenger-open]')];
    status = document.getElementById('messenger-status');
    buttons.forEach((button) => button.addEventListener('click', openMessenger));
    render(ready ? 'Canal de atendimento disponível.' : timedOut
      ? 'O chat não carregou. Verifique sua conexão e recarregue a página.'
      : 'Carregando o canal de atendimento…');
  }

  // A inscrição ocorre no head para não perder a inicialização assíncrona.
  if (typeof window.Genesys === 'function') {
    loadTimer = window.setTimeout(() => {
      timedOut = true;
      console.warn('[Messenger] Evento Messenger.ready não recebido no prazo.');
      render('O chat não carregou. Verifique sua conexão e recarregue a página.');
    }, LOAD_TIMEOUT_MS);

    try {
      window.Genesys('subscribe', 'Messenger.ready', () => {
        ready = true;
        window.clearTimeout(loadTimer);
        render('Canal de atendimento disponível.');
      });
    } catch (error) {
      window.clearTimeout(loadTimer);
      timedOut = true;
      console.warn('[Messenger] Falha ao inscrever evento:', error);
    }
  } else {
    timedOut = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeControls, { once: true });
  } else {
    initializeControls();
  }
})();
