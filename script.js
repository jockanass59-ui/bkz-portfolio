const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
const backToTop = document.querySelector('.back-to-top');

function closeMenu() {
  menuButton.classList.remove('open');
  navLinks.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Ouvrir le menu');
}

menuButton.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuButton.classList.toggle('open', isOpen);
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
});

document.querySelectorAll('.nav-links a, footer a[href^="#"]').forEach(link => {
  link.addEventListener('click', closeMenu);
});

window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 30);
  backToTop.classList.toggle('visible', window.scrollY > 600);
}, { passive: true });

backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));

const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      document.querySelectorAll('.nav-links a').forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
      });
    }
  });
}, { rootMargin: '-35% 0px -55%', threshold: 0 });
document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));

const counterObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const counter = entry.target;
    const target = Number(counter.dataset.target);
    const startedAt = performance.now();
    const duration = 1400;
    const tick = now => {
      const progress = Math.min((now - startedAt) / duration, 1);
      counter.textContent = Math.floor(target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    counterObserver.unobserve(counter);
  });
}, { threshold: 0.7 });
document.querySelectorAll('.counter').forEach(counter => counterObserver.observe(counter));

const form = document.querySelector('#contact-form');
const status = form.querySelector('.form-status');
const fields = [...form.querySelectorAll('input, select, textarea')];

function validateField(field) {
  const error = field.parentElement.querySelector('.error');
  let message = '';
  if (field.required && !field.value.trim()) message = 'Ce champ est requis.';
  if (field.type === 'email' && field.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value)) message = 'Saisissez une adresse email valide.';
  if (field.name === 'message' && field.value.trim() && field.value.trim().length < 15) message = 'Ajoutez au moins 15 caractères.';
  field.classList.toggle('invalid', Boolean(message));
  field.setAttribute('aria-invalid', String(Boolean(message)));
  error.textContent = message;
  return !message;
}

fields.forEach(field => field.addEventListener('blur', () => validateField(field)));
form.addEventListener('submit', event => {
  event.preventDefault();
  const isValid = fields.every(validateField);
  if (!isValid) {
    status.textContent = 'Veuillez vérifier les champs indiqués.';
    status.style.color = '#fb7185';
    form.querySelector('.invalid')?.focus();
    return;
  }
  status.textContent = 'Merci ! Votre demande a bien été préparée. BKZ vous répondra rapidement.';
  status.style.color = '#34d399';
  form.reset();
  fields.forEach(field => field.removeAttribute('aria-invalid'));
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMenu();
});

// Assistant BKZ — conversation locale, sans service externe.
const chat = document.querySelector('.bkz-chat');
const chatWindow = document.querySelector('#chat-window');
const chatLaunch = document.querySelector('.chat-launch');
const chatClose = document.querySelector('.chat-close');
const chatMessages = document.querySelector('#chat-messages');
const chatQuickReplies = document.querySelector('#chat-quick-replies');
const chatForm = document.querySelector('#chat-form');
const chatInput = document.querySelector('#chat-input');
const CHAT_KEY = 'bkzChatSession';
const initialMessage = 'Bonjour 👋 Je suis l’assistant BKZ. Comment puis-je vous aider aujourd’hui ?';
const quickReplies = ['Automatisation n8n', 'Dashboard professionnel', 'Bot Telegram / WhatsApp', 'Solution IA', 'Demander une démo', 'Parler avec BKZ'];

let chatState = {
  messages: [],
  userMessageCount: 0,
  leadStage: 0,
  lead: { name: '', phone: '', request: '' },
  handoffShown: false
};

try {
  const savedChat = JSON.parse(sessionStorage.getItem(CHAT_KEY));
  if (savedChat?.messages && Array.isArray(savedChat.messages)) chatState = { ...chatState, ...savedChat, lead: { ...chatState.lead, ...savedChat.lead } };
} catch (error) {
  sessionStorage.removeItem(CHAT_KEY);
}

function saveChat() {
  sessionStorage.setItem(CHAT_KEY, JSON.stringify(chatState));
}

function scrollChat() {
  requestAnimationFrame(() => { chatMessages.scrollTop = chatMessages.scrollHeight; });
}

function createMessage(text, sender, save = true, handoffUrl = '') {
  const message = document.createElement('div');
  message.className = `chat-message ${sender}`;
  const content = document.createElement('span');
  content.textContent = text;
  message.appendChild(content);
  if (handoffUrl) {
    const link = document.createElement('a');
    link.className = 'whatsapp-handoff';
    link.href = handoffUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    link.innerHTML = '<i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Envoyer sur WhatsApp';
    link.setAttribute('aria-label', 'Envoyer votre demande à BKZ sur WhatsApp');
    message.appendChild(link);
  }
  chatMessages.appendChild(message);
  if (save) {
    chatState.messages.push({ text, sender, handoffUrl });
    saveChat();
  }
  scrollChat();
}

function showTyping(callback) {
  const typing = document.createElement('div');
  typing.className = 'chat-message bot typing';
  typing.setAttribute('aria-label', 'L’assistant écrit');
  typing.innerHTML = '<i></i><i></i><i></i>';
  chatMessages.appendChild(typing);
  scrollChat();
  window.setTimeout(() => {
    typing.remove();
    callback();
  }, 650);
}

function renderQuickReplies() {
  chatQuickReplies.innerHTML = '';
  if (chatState.leadStage > 0 || chatState.handoffShown) return;
  quickReplies.forEach(label => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quick-reply';
    button.textContent = label;
    button.addEventListener('click', () => sendChatMessage(label));
    chatQuickReplies.appendChild(button);
  });
}

function standardResponse(message) {
  const normalized = message.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/n8n|workflow|automati/.test(normalized)) return 'BKZ crée des workflows n8n pour automatiser vos tâches répétitives, connecter vos outils et gagner du temps.';
  if (/dashboard|tableau de bord|donnee|performance/.test(normalized)) return 'Nous développons des dashboards modernes pour centraliser vos données, suivre vos performances et faciliter vos décisions.';
  if (/bot|telegram|whatsapp|assistant/.test(normalized)) return 'Nous créons des bots Telegram, WhatsApp et des assistants automatisés adaptés à votre activité.';
  if (/\bia\b|intelligence artificielle|ai/.test(normalized)) return 'BKZ peut intégrer l’intelligence artificielle dans vos processus pour analyser, classer, générer ou automatiser des actions.';
  if (/demo|demonstration|essai/.test(normalized)) return 'Nous pouvons préparer une première démonstration adaptée à votre besoin. Quel type de solution souhaitez-vous ?';
  if (/prix|tarif|cout|budget|combien/.test(normalized)) return 'Le prix dépend de la complexité du projet. Une première analyse et une démonstration peuvent être proposées avant le développement complet.';
  if (/parler|contact|humain|bkz/.test(normalized)) return 'Avec plaisir. Je vais recueillir quelques informations pour préparer votre demande.';
  return 'Je peux vous renseigner sur nos automatisations n8n, dashboards, bots, solutions IA et démonstrations.';
}

function buildWhatsAppUrl() {
  const text = `Bonjour BKZ,\nNom: ${chatState.lead.name}\nTéléphone: ${chatState.lead.phone}\nBesoin: ${chatState.lead.request}`;
  return `https://wa.me/212708434058?text=${encodeURIComponent(text)}`;
}

function finishLead() {
  chatState.handoffShown = true;
  chatState.leadStage = 4;
  renderQuickReplies();
  createMessage('Merci. Votre demande est prête à être envoyée à BKZ.', 'bot', true, buildWhatsAppUrl());
}

function handleLeadAnswer(message) {
  if (chatState.leadStage === 1) {
    chatState.lead.name = message;
    chatState.leadStage = 2;
    createMessage('Quel est votre numéro de téléphone ou WhatsApp ?', 'bot');
  } else if (chatState.leadStage === 2) {
    chatState.lead.phone = message;
    chatState.leadStage = 3;
    createMessage('Décrivez brièvement votre besoin.', 'bot');
  } else if (chatState.leadStage === 3) {
    chatState.lead.request = message;
    finishLead();
  }
  saveChat();
}

function sendChatMessage(rawMessage) {
  const message = rawMessage.trim();
  if (!message) return;
  createMessage(message, 'user');
  chatInput.value = '';
  chatState.userMessageCount += 1;
  saveChat();
  showTyping(() => {
    if (chatState.leadStage > 0 && chatState.leadStage < 4) {
      handleLeadAnswer(message);
      return;
    }
    createMessage(standardResponse(message), 'bot');
    if (chatState.userMessageCount >= 3 && !chatState.handoffShown) {
      chatState.leadStage = 1;
      renderQuickReplies();
      window.setTimeout(() => createMessage('Puis-je avoir votre nom ?', 'bot'), 350);
      saveChat();
    }
  });
}

function toggleChat(forceOpen) {
  const isOpen = typeof forceOpen === 'boolean' ? forceOpen : !chat.classList.contains('open');
  chat.classList.toggle('open', isOpen);
  chatWindow.setAttribute('aria-hidden', String(!isOpen));
  chatLaunch.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) window.setTimeout(() => chatInput.focus(), 250);
}

chatLaunch.addEventListener('click', () => toggleChat());
chatClose.addEventListener('click', () => toggleChat(false));
chatForm.addEventListener('submit', event => {
  event.preventDefault();
  sendChatMessage(chatInput.value);
});

if (!chatState.messages.length) createMessage(initialMessage, 'bot');
else chatState.messages.forEach(message => createMessage(message.text, message.sender, false, message.handoffUrl || ''));
renderQuickReplies();

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && chat.classList.contains('open')) toggleChat(false);
});
