/* =====================================================================
   Tanya AI — chat widget for litwellnesssolutions.com (Wix)

   Install once, site-wide: Wix Dashboard -> Settings -> Custom Code ->
   + Add Custom Code -> paste, "All pages", "Load code once", "Body - end":

   <script src="https://chatgptmentoring.github.io/lit-wellness-embeds/tanya-ai/tanya-ai.js"
           data-endpoint="https://xagfmcbpqpkfrtqkwjzg.supabase.co/functions/v1/tanya-chat"
           defer></script>

   Options (data- attributes on the script tag):
     data-endpoint   required — the tanya-chat Edge Function URL
     data-nudge      seconds before the friendly greeting pops up (default 45, 0 = off
                     — this also turns off the page and section nudges)
     data-inline     CSS selector: render a full chat panel inside that element
                     instead of the floating bubble

   No keys live here. The OpenAI key and the book stay in Supabase.
   ===================================================================== */
(function () {
  'use strict';

  if (window.__TANYA_AI_LOADED__) return;
  window.__TANYA_AI_LOADED__ = true;

  var script = document.currentScript || (function () {
    var s = document.querySelectorAll('script[src*="tanya-ai.js"]');
    return s[s.length - 1];
  })();
  if (!script) return;

  var BASE = script.src.replace(/tanya-ai\.js(\?.*)?$/, '');
  var ENDPOINT = script.getAttribute('data-endpoint') || '';
  var NUDGE_MS = Math.max(0, parseInt(script.getAttribute('data-nudge') || '45', 10)) * 1000;
  var INLINE_SEL = script.getAttribute('data-inline') || '';
  var INSIDE_IFRAME = window.self !== window.top;

  var STORE = 'tanya_ai_v2';
  var NUDGE_KEY = 'tanya_ai_nudges_v3';   // { shown: [topic ids], off: bool } for this visit
  var MAX_NUDGES = 3;                      // topic nudges per visit — helpful, never pushy
  var NUDGE_LINGER_MS = 22000;             // a nudge fades away on its own after this
  var CONSENT_KEY = 'tanya_ai_consent_v1';
  var CONSENT_VERSION = '2026-09-15';
  var MAX_STORED = 30;

  var AVATAR = 'https://static.wixstatic.com/media/dca1c2_ad3d1a3d26ad4ec2a3238ed019a9763a~mv2.jpg/v1/fill/w_132,h_132,al_t,q_85,enc_auto/tanya.jpg';
  var SITE = 'https://www.litwellnesssolutions.com';
  var PRIVACY_URL = script.getAttribute('data-privacy') || SITE + '/privacy-policy';
  var TERMS_URL = script.getAttribute('data-terms') || SITE + '/terms-and-conditions';

  var CTA = {
    BOOK_LINK:         { label: 'Get “Food Isn’t the Problem”', icon: 'book',   url: 'https://www.amazon.com/Food-Isnt-Problem-Understanding-Emotional/dp/B0HHCBCQGB/', kind: 'primary' },
    JOURNAL_LINK:      { label: 'The Mindful Me Journey',                  icon: 'journal', url: SITE + '/the-mindful-me-journey', kind: 'soft' },
    CTA_MINDFUL:       { label: 'The 5-Week Mindful Me Program',           icon: 'leaf',   url: SITE + '/mindful-coaching-program', kind: 'blue' },
    CTA_INTENSIVE:     { label: 'The 4-Month Coaching Intensive',          icon: 'leaf',   url: SITE + '/coaching-intensive', kind: 'blue' },
    CTA_STRATEGY_CALL: { label: 'Book Free Consultation',                  icon: 'call',   url: 'https://secure.gethealthie.com/appointments/embed_appt?dietitian_id=420052&require_offering=true&offering_id=76499&hide_package_images=false&primary_color=355d80', kind: 'primary' },
    CTA_INSURANCE:     { label: 'Check Your Insurance',                    icon: 'shield', url: 'https://signup.faynutrition.com/book/tanya-jolliffe/ddfa1a', kind: 'blue' },
    CTA_RESOURCES:     { label: 'Free Tools',                              icon: 'spark',  url: SITE + '/free-resources', kind: 'soft' }
  };

  /* If the visitor asks about an offer by name and the AI forgets its button,
     add the matching button. Order matters: "book a call" is a call, not the
     book; "Mindful Me Journey" is the journal, not the program. */
  var INTENTS = [
    [/\b(strategy (call|session)|free (call|consult\w*)|book (a|an) (call|appointment|session)|talk (to|with) tanya|work with (you|tanya))\b/i, 'CTA_STRATEGY_CALL'],
    [/\b(intensive|4[- ]?month|four[- ]month)\b/i, 'CTA_INTENSIVE'],
    [/\b(5[- ]?week|five[- ]week|mindful me (coaching )?program)\b/i, 'CTA_MINDFUL'],
    [/\b(journal|mindful me journey)\b/i, 'JOURNAL_LINK'],
    [/\b(insurance|insured|coverage|covered)\b/i, 'CTA_INSURANCE'],
    [/\b(book|food isn.?t the problem)\b/i, 'BOOK_LINK'],
    [/\bfree (tools|resources)\b/i, 'CTA_RESOURCES']
  ];
  var CRISIS = /\b(suicid\w*|kill (my|him|her)self|want to die|don'?t want to (live|be here)|self[- ]?harm|hurt(ing)? myself|purg(e|ing)|laxatives?)\b/i;

  function ensureCta(userText, reply) {
    if (/\[[A-Z_]+\]/.test(reply) || CRISIS.test(userText)) return reply;
    for (var i = 0; i < INTENTS.length; i++) {
      if (INTENTS[i][0].test(userText)) return reply.replace(/\s+$/, '') + '\n[' + INTENTS[i][1] + ']';
    }
    return reply;
  }

  var ICONS = {
    book:    '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20"/>',
    journal: '<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M9 7h6M9 11h6"/>',
    leaf:    '<path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z"/><path d="M5 19l7-7"/>',
    call:    '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    shield:  '<path d="M12 3 4 6v6c0 4.4 3.4 8.3 8 9 4.6-.7 8-4.6 8-9V6z"/>',
    spark:   '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    chat:    '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.1A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/>',
    send:    '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    close:   '<path d="M18 6 6 18M6 6l12 12"/>',
    reset:   '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
  }

  var STARTERS = [
    { label: 'What is emotional eating, really?', prompt: 'What is emotional eating, really? How do I know if that’s what I’m doing?' },
    { label: 'Tell me about your new book',        prompt: 'Tell me about your new book, Food Isn’t the Problem. Who is it for?' },
    { label: 'I’m craving something right now', prompt: 'I’m having a craving right now and I’d love some help figuring out what’s going on.' },
    { label: 'Which program is right for me?',     prompt: 'I’m thinking about working with you. What are my options, and how do I know which one fits?' }
  ];

  /* Proactive nudges. A topic pops up when the visitor lands on a matching
     page (PAGE_NUDGES) or lingers on a matching homepage section
     (SECTION_NUDGES — found by the embed's iframe src). At most MAX_NUDGES
     topics per visit (plus the generic hello, only if nothing else showed
     first), each once, each fading after NUDGE_LINGER_MS. Dismissing one,
     or opening the chat, ends them for the visit. Clicking one opens the
     chat with that topic's question ready as the first quick-start chip. */
  var TOPICS = {
    book:      { text: 'Curious about Tanya’s new book, **Food Isn’t the Problem**? Ask me anything — who it’s for, what’s inside, or where to start.',
                 go: 'Ask about the book',
                 opened: 'Happy to talk about **Food Isn’t the Problem**! Ask me who it’s for, what’s inside, or how to use one of the tools from the book.',
                 starter: { label: 'Tell me about the new book', prompt: 'Tell me about your new book, Food Isn’t the Problem. Who is it for?' } },
    emotional: { text: 'Looking for help with **emotional eating**? I can help you tell physical hunger from feelings — privately, right now.',
                 go: 'Talk it through',
                 starter: { label: 'What is emotional eating, really?', prompt: 'What is emotional eating, really? How do I know if that’s what I’m doing?' } },
    insurance: { text: 'Wondering whether **insurance** covers your sessions? I can walk you through how to check in a couple of minutes.',
                 go: 'Ask about insurance',
                 starter: { label: 'Can I use my insurance?', prompt: 'Can I use my insurance for nutrition counseling with you? How do I check my coverage?' } },
    journal:   { text: 'Wondering how the journal works day to day? Ask me — I can walk you through Phase One.',
                 go: 'Ask about the journal',
                 starter: { label: 'How does the journal work?', prompt: 'How does The Mindful Me Journey journal work day to day?' } },
    intensive: { text: 'Curious about the **4-month Intensive**? I can answer the real questions — like whether you actually need it — before you book anything.',
                 go: 'Ask a question' },
    mindful:   { text: 'The **5-week Mindful Me program** is the gentlest on-ramp. Want help figuring out if it fits where you are?',
                 go: 'Help me decide' },
    tools:     { text: 'Not sure which free tool to start with? Tell me what’s going on and I’ll point you to the one that helps most.',
                 go: 'Point me to one' },
    hunger:    { text: 'Here’s a question to start: *are you hungry, or are you feeling something?* I can help you tell the difference.',
                 go: 'Help me tell',
                 starter: { label: 'Hungry or feeling something?', prompt: 'How can I tell whether I’m physically hungry or eating because of a feeling?' } },
    contact:   { text: 'Before you reach out — can I help with something quick? Sometimes five minutes here answers it.',
                 go: 'Ask a quick question' },
    hello:     { text: 'Hi, I’m Tanya’s AI coach 🤍 I’m trained on her new book, *Food Isn’t the Problem*. Want to chat about what brought you here?',
                 go: 'Start a chat' }
  };

  // [path contains, topic, seconds on the page] — first match wins.
  var PAGE_NUDGES = [
    ['food-isnt-the-problem',    'book',      8],
    ['books',                    'book',      8],
    ['the-mindful-me-journey',   'journal',  12],
    ['insurance',                'insurance', 10],
    ['coaching-intensive',       'intensive', null],
    ['mindful-coaching-program', 'mindful',   null],
    ['free-resources',           'tools',     null],
    ['mindful-eating',           'hunger',    15],
    ['contact',                  'contact',   null],
    ['',                         'hello',     null]    // null = data-nudge delay
  ];

  // [embed iframe src contains, topic] — shown after the section has been
  // on screen for SECTION_DWELL_MS.
  var SECTION_NUDGES = [
    ['11-books',             'book'],
    ['03-pain-points',       'emotional'],
    ['10-insurance-steps',   'insurance'],
    ['20-insurance-coverage','insurance'],
    ['21-food-isnt',         'book']
  ];
  var SECTION_DWELL_MS = 2500;

  /* ---------------- Utilities ---------------- */
  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }
  function sget(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* Consent to the chat notice is remembered in localStorage, so a returning
     visitor isn't asked again until the notice version changes. */
  var memoryConsent = null;
  function getConsent() {
    var c = memoryConsent;
    try { c = JSON.parse(localStorage.getItem(CONSENT_KEY)) || c; } catch (e) {}
    return c && c.version === CONSENT_VERSION && c.at ? c : null;
  }
  function saveConsent() {
    var c = { at: new Date().toISOString(), version: CONSENT_VERSION };
    memoryConsent = c;
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch (e) {}
    return c;
  }
  function newId() {
    var a = new Uint8Array(12);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function isInternal(url) { return url.indexOf(SITE) === 0; }
  function linkTarget(url) {
    if (!isInternal(url)) return ' target="_blank" rel="noopener noreferrer"';
    return INSIDE_IFRAME ? ' target="_top"' : '';
  }

  /* ---------------- Markdown (escape first, then format) ---------------- */
  function inline(s) {
    return s
      .replace(/\*\*\*([^*\n]+?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, '$1<em>$2</em>');
  }
  function markdown(text) {
    return esc(text).split(/\n\s*\n+/).map(function (block) {
      block = block.trim();
      if (!block) return '';
      if (/^&gt;\s?/.test(block)) {
        return '<blockquote>' + inline(block.split('\n').map(function (l) { return l.replace(/^&gt;\s?/, ''); }).join('<br>')) + '</blockquote>';
      }
      var lines = block.split('\n');
      if (lines.every(function (l) { return /^\s*[-*•]\s+/.test(l); })) {
        return '<ul>' + lines.map(function (l) { return '<li>' + inline(l.replace(/^\s*[-*•]\s+/, '')) + '</li>'; }).join('') + '</ul>';
      }
      if (lines.every(function (l) { return /^\s*\d+[.)]\s+/.test(l); })) {
        return '<ol>' + lines.map(function (l) { return '<li>' + inline(l.replace(/^\s*\d+[.)]\s+/, '')) + '</li>'; }).join('') + '</ol>';
      }
      return '<p>' + inline(block.replace(/\n/g, '<br>')) + '</p>';
    }).join('');
  }

  /* Strip CTA tokens from the prose and render them as buttons. While a reply
     is still streaming, hide a half-arrived "[CTA_..." at the very end. */
  function renderAssistant(text, streaming) {
    var found = [];
    var prose = text.replace(/\[([A-Z_]+)\]/g, function (m, key) {
      if (CTA[key]) { if (found.indexOf(key) === -1) found.push(key); return ''; }
      return m;
    });
    if (streaming) prose = prose.replace(/\[[A-Z_]*$/, '');
    var html = markdown(prose.replace(/[ \t]+\n/g, '\n').trim());
    if (found.length && !streaming) {
      html += '<div class="tai-ctas">' + found.slice(0, 1).map(function (key) {
        var c = CTA[key];
        return '<a class="tai-cta tai-cta--' + c.kind + '" href="' + esc(c.url) + '"' + linkTarget(c.url) +
          ' data-cta="' + key + '">' + icon(c.icon) + '<span>' + esc(c.label) + '</span></a>';
      }).join('') + '</div>';
    }
    return html;
  }

  /* ---------------- Styles + fonts ---------------- */
  function loadAssets() {
    if (!document.querySelector('link[data-tanya-ai-css]')) {
      var css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = BASE + 'tanya-ai.css?v=5';
      css.setAttribute('data-tanya-ai-css', '');
      document.head.appendChild(css);
    }
    if (!document.querySelector('link[data-tanya-ai-fonts]')) {
      var f = document.createElement('link');
      f.rel = 'stylesheet';
      f.href = 'https://fonts.googleapis.com/css2?family=Karla:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,500;1,6..72,400&display=swap';
      f.setAttribute('data-tanya-ai-fonts', '');
      document.head.appendChild(f);
    }
  }

  /* ---------------- Chat ---------------- */
  function Chat(mount, inlineMode) {
    var saved = sget(STORE) || {};
    this.sessionId = saved.sessionId || newId();
    this.history = Array.isArray(saved.history) ? saved.history : [];
    this.inlineMode = inlineMode;
    this.busy = false;
    this.build(mount);
  }

  Chat.prototype.persist = function () {
    sset(STORE, { sessionId: this.sessionId, history: this.history.slice(-MAX_STORED) });
  };

  Chat.prototype.build = function (mount) {
    var self = this;
    this.root = el(
      '<section class="tai tai-panel' + (this.inlineMode ? ' tai-panel--inline' : '') + '" role="dialog" aria-label="Chat with Tanya’s AI coach">' +
        '<header class="tai-head">' +
          '<span class="tai-avatar"><img src="' + AVATAR + '" alt=""><i></i></span>' +
          '<span class="tai-head-text"><strong>Tanya</strong><small>AI coach · <em>Food Isn’t the Problem</em></small></span>' +
          '<button class="tai-icon-btn" type="button" data-act="reset" aria-label="Start a new conversation" title="New conversation">' + icon('reset') + '</button>' +
          (this.inlineMode ? '' : '<button class="tai-icon-btn" type="button" data-act="close" aria-label="Close chat">' + icon('close') + '</button>') +
        '</header>' +
        '<div class="tai-log" aria-live="polite"></div>' +
        '<form class="tai-compose">' +
          '<textarea rows="1" maxlength="1500" placeholder="Tell me what’s on your mind…" aria-label="Your message"></textarea>' +
          '<button class="tai-send" type="submit" aria-label="Send">' + icon('send') + '</button>' +
        '</form>' +
        '<p class="tai-fine">AI coaching guidance, not medical or mental-health care. In crisis? Call or text 988.</p>' +
      '</section>'
    );

    this.log = this.root.querySelector('.tai-log');
    this.input = this.root.querySelector('textarea');
    this.sendBtn = this.root.querySelector('.tai-send');

    this.root.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); self.send(); });
    this.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); self.send(); }
    });
    this.input.addEventListener('input', function () {
      self.input.style.height = 'auto';
      self.input.style.height = Math.min(self.input.scrollHeight, 120) + 'px';
    });
    this.root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.getAttribute('data-act') === 'close') self.close();
      if (b.getAttribute('data-act') === 'reset') self.reset();
    });

    mount.appendChild(this.root);
    this.renderAll();
  };

  Chat.prototype.setComposer = function (enabled) {
    this.input.disabled = !enabled;
    this.sendBtn.disabled = !enabled;
    this.input.placeholder = enabled ? 'Tell me what’s on your mind…' : 'Tap “Start chat” above to begin';
  };

  Chat.prototype.renderConsent = function (greeting, starter) {
    var self = this;
    this.log.innerHTML = '';
    this.setComposer(false);
    var card = el(
      '<div class="tai-consent">' +
        '<strong>Before we chat</strong>' +
        '<ul>' +
          '<li>I’m an <b>AI coach</b> trained on Tanya’s book — not a doctor, therapist, or emergency service. In a crisis, call or text <b>988</b>.</li>' +
          '<li>Your chat is <b>saved for up to 12 months</b> and processed by our service providers (OpenAI and Supabase) to answer you and improve this coach.</li>' +
          '<li>Only share what you <b>feel comfortable sharing</b> — you never need to give your name or contact details to chat.</li>' +
        '</ul>' +
        '<p>By tapping Start chat, you agree to the <a data-l="terms">Terms &amp; Conditions</a> and consent to this under the <a data-l="privacy">Privacy Policy</a>, including its Consumer Health Data notice.</p>' +
        '<button type="button" class="tai-consent-go">Start chat</button>' +
      '</div>'
    );
    card.querySelector('[data-l="terms"]').href = TERMS_URL;
    card.querySelector('[data-l="privacy"]').href = PRIVACY_URL;
    Array.prototype.forEach.call(card.querySelectorAll('a'), function (a) {
      if (INSIDE_IFRAME) a.target = '_top';
    });
    card.querySelector('.tai-consent-go').addEventListener('click', function () {
      saveConsent();
      self.renderAll(greeting, starter);
      self.input.focus();
    });
    this.log.appendChild(card);
    this.scroll();
  };

  Chat.prototype.renderAll = function (greeting, starter) {
    var self = this;
    if (!getConsent()) { this.renderConsent(greeting, starter); return; }
    this.setComposer(true);
    this.log.innerHTML = '';
    if (!this.history.length) {
      this.bubble('assistant', greeting ||
        'Hi, I’m **Tanya’s AI coach** — so glad you’re here.\n\n' +
        'I’m trained on my new book, *Food Isn’t the Problem*. I can answer questions about emotional eating and my programs, or walk with you through a craving right now. What’s on your mind?');
      var wrap = el('<div class="tai-starters"><span>Quick start</span></div>');
      var list = STARTERS.slice();
      if (starter) {
        list = list.filter(function (s) { return s.prompt !== starter.prompt; });
        list.unshift(starter);
        list = list.slice(0, 4);
      }
      list.forEach(function (s) {
        var chip = el('<button type="button" class="tai-chip"></button>');
        chip.textContent = s.label;
        chip.addEventListener('click', function () { self.input.value = s.prompt; self.send(); });
        wrap.appendChild(chip);
      });
      this.log.appendChild(wrap);
    } else {
      this.history.forEach(function (m) { self.bubble(m.role, m.content); });
    }
    this.scroll();
  };

  Chat.prototype.bubble = function (role, text) {
    var b = el('<div class="tai-msg tai-msg--' + role + '"></div>');
    if (role === 'user') b.textContent = text;
    else b.innerHTML = renderAssistant(text, false);
    this.log.appendChild(b);
    return b;
  };

  Chat.prototype.scroll = function () {
    var log = this.log;
    requestAnimationFrame(function () { log.scrollTop = log.scrollHeight; });
  };

  Chat.prototype.open = function () {
    this.root.classList.add('is-open');
    if (launcher) launcher.classList.add('is-hidden');
    hideNudge();
    var input = this.input;
    setTimeout(function () { input.focus(); }, 60);
  };
  Chat.prototype.close = function () {
    this.root.classList.remove('is-open');
    if (launcher) launcher.classList.remove('is-hidden');
  };
  Chat.prototype.isOpen = function () { return this.root.classList.contains('is-open'); };

  Chat.prototype.reset = function () {
    if (this.busy) return;
    this.history = [];
    this.sessionId = newId();
    this.persist();
    this.renderAll();
  };

  Chat.prototype.send = function () {
    var self = this;
    var text = (this.input.value || '').trim();
    if (!text || this.busy) return;
    var consent = getConsent();
    if (!consent) { this.renderConsent(); return; }
    if (!ENDPOINT) { this.bubble('assistant', 'Chat isn’t connected yet — please check back soon.'); return; }

    var starters = this.log.querySelector('.tai-starters');
    if (starters) starters.remove();

    this.input.value = '';
    this.input.style.height = 'auto';
    this.history.push({ role: 'user', content: text });
    this.persist();
    this.bubble('user', text);

    this.busy = true;
    this.sendBtn.disabled = true;
    var out = this.bubble('assistant', '');
    out.classList.add('is-typing');
    out.innerHTML = '<span class="tai-dots"><i></i><i></i><i></i></span>';
    this.scroll();

    var reply = '';
    var pending = false;
    var finished = false;
    function paint(streaming) {
      // A frame queued by the last delta must not repaint over the final
      // render (it would strip the CTA button, which only shows when done).
      if (streaming && finished) return;
      out.classList.remove('is-typing');
      out.innerHTML = renderAssistant(reply, streaming) || '<span class="tai-dots"><i></i><i></i><i></i></span>';
      self.scroll();
    }
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { pending = false; paint(true); });
    }
    function finish(errorText) {
      if (finished) return;
      finished = true;
      if (errorText && !reply) reply = errorText;
      if (!errorText && reply) reply = ensureCta(text, reply);
      paint(false);
      if (reply && !errorText) {
        self.history.push({ role: 'assistant', content: reply });
        self.persist();
      } else if (errorText) {
        // Let the visitor retry the same message.
        self.history.pop();
        self.persist();
      }
      self.busy = false;
      self.sendBtn.disabled = false;
      if (!matchMedia('(pointer: coarse)').matches) self.input.focus();
    }

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: this.sessionId,
        consent: consent,
        messages: this.history.slice(-16),
        page: { url: (INSIDE_IFRAME ? document.referrer : location.href) || location.href, title: INSIDE_IFRAME ? '' : document.title }
      })
    }).then(function (res) {
      var type = res.headers.get('content-type') || '';
      if (!res.ok || type.indexOf('text/event-stream') === -1) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          finish(j.error || 'Hmm — something tripped me up. Mind trying that again?');
        });
      }
      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var buffer = '';
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) { finish(); return; }
          buffer += decoder.decode(r.value, { stream: true });
          var events = buffer.split('\n\n');
          buffer = events.pop();
          for (var i = 0; i < events.length; i++) {
            var line = events[i].replace(/^data:\s?/, '');
            if (!line) continue;
            try {
              var msg = JSON.parse(line);
              if (msg.delta) { reply += msg.delta; schedule(); }
              if (msg.error) { finish(msg.error); return; }
            } catch (e) { /* ignore partial */ }
          }
          return pump();
        });
      }
      return pump();
    }).catch(function () {
      finish('A network hiccup interrupted us. Mind trying that again?');
    });
  };

  /* ---------------- Floating launcher + nudge ---------------- */
  var launcher = null;
  var nudge = null;
  var chat = null;

  function nudgeState() {
    var st = sget(NUDGE_KEY) || {};
    return { shown: Array.isArray(st.shown) ? st.shown : [], off: !!st.off };
  }
  function stopNudges() {
    var st = nudgeState();
    st.off = true;
    sset(NUDGE_KEY, st);
    clearTimeout(pageTimer);
    hideNudge();
  }
  function canNudge(topic) {
    var st = nudgeState();
    if (NUDGE_MS < 1000 || st.off || st.shown.indexOf(topic) !== -1) return false;
    if (chat && (chat.isOpen() || chat.history.length)) return false;
    // The generic hello only shows if nothing else has; it never uses up a
    // topic slot, so a visitor who idles at the top still gets the book nudge.
    if (topic === 'hello') return st.shown.length === 0;
    return st.shown.filter(function (t) { return t !== 'hello'; }).length < MAX_NUDGES;
  }

  function showNudge(topic) {
    if (!TOPICS[topic] || !canNudge(topic)) return;
    var t = TOPICS[topic];
    var st = nudgeState();
    st.shown.push(topic);
    sset(NUDGE_KEY, st);

    if (nudge) { nudge.remove(); nudge = null; }
    var n = el(
      '<div class="tai tai-nudge" role="status">' +
        '<button type="button" class="tai-nudge-x" aria-label="Dismiss">' + icon('close') + '</button>' +
        '<img src="' + AVATAR + '" alt="">' +
        '<div><strong>Tanya</strong><p></p>' +
          '<span class="tai-nudge-go">' + esc(t.go || 'Chat with me') + ' <span aria-hidden="true">→</span></span></div>' +
      '</div>'
    );
    n.querySelector('p').innerHTML = inline(esc(t.text));
    nudge = n;
    document.body.appendChild(n);
    requestAnimationFrame(function () { requestAnimationFrame(function () { n.classList.add('is-in'); }); });
    launcher.classList.add('has-nudge');

    var linger = setTimeout(function () { if (nudge === n) hideNudge(); }, NUDGE_LINGER_MS);
    n.addEventListener('mouseenter', function () { clearTimeout(linger); });
    n.addEventListener('click', function (e) {
      clearTimeout(linger);
      if (e.target.closest('.tai-nudge-x')) { stopNudges(); return; }
      stopNudges();
      if (!chat.history.length) chat.renderAll(t.text + '\n\nWhat’s on your mind?', t.starter);
      chat.open();
    });
  }

  /* ---------------- Page-level overlay for embeds ----------------
     An embed (the hero) can ask the page to show a panel, because inside
     its own iframe a panel is clipped by the embed box and covered by the
     Wix header and headline. Content arrives as data and is written with
     textContent — never as HTML. */
  var overlay = null;
  var overlayReturn = null;

  function safeUrl(u) { return typeof u === 'string' && /^https:\/\//.test(u) ? u : ''; }

  function closeOverlay() {
    if (!overlay) return;
    var ov = overlay;
    overlay = null;
    ov.classList.remove('is-in');
    document.documentElement.style.overflow = '';
    setTimeout(function () { ov.remove(); }, 300);
    if (overlayReturn && overlayReturn.focus) overlayReturn.focus();
  }

  function showOverlay(d) {
    closeOverlay();
    var ov = el(
      '<div class="tai tai-ov" role="dialog" aria-modal="true">' +
        '<div class="tai-ov-bd" data-close></div>' +
        '<div class="tai-ov-card">' +
          '<button type="button" class="tai-ov-x" data-close aria-label="Close">' + icon('close') + '</button>' +
          '<p class="tai-ov-eyebrow"></p>' +
          '<h2 class="tai-ov-title"></h2>' +
          '<div class="tai-ov-list"></div>' +
          '<p class="tai-ov-note"></p>' +
        '</div>' +
      '</div>'
    );
    ov.querySelector('.tai-ov-eyebrow').textContent = d.eyebrow || '';
    ov.querySelector('.tai-ov-title').textContent = d.title || '';
    var note = ov.querySelector('.tai-ov-note');
    if (d.note) note.textContent = d.note; else note.remove();

    var list = ov.querySelector('.tai-ov-list');
    (d.items || []).slice(0, 6).forEach(function (it) {
      var card = el(
        '<article class="tai-ov-item">' +
          '<span class="tai-ov-pic"><img alt=""></span>' +
          '<div class="tai-ov-body">' +
            '<p class="tai-ov-by"></p>' +
            '<h3 class="tai-ov-name"></h3>' +
            '<p class="tai-ov-why"></p>' +
          '</div>' +
        '</article>'
      );
      var pic = card.querySelector('.tai-ov-pic');
      var img = pic.querySelector('img');
      var pair = (it.imgs || []).filter(function (x) { return x && safeUrl(x.src); });
      if (pair.length === 2) {
        // Two years of the same award: back one tilted behind the front one.
        pic.innerHTML = '<span class="tai-ov-duo"><img class="back" alt=""><img class="front" alt=""></span>';
        var two = pic.querySelectorAll('img');
        pair.forEach(function (x, n) { two[n].src = x.src; two[n].alt = String(x.alt || ''); });
      } else if (safeUrl(it.img)) { img.src = it.img; img.alt = String(it.alt || ''); }
      else pic.remove();
      card.querySelector('.tai-ov-by').textContent = it.by || '';
      card.querySelector('.tai-ov-name').textContent = it.title || '';
      card.querySelector('.tai-ov-why').textContent = it.why || '';
      if (safeUrl(it.href)) {
        var a = el('<a class="tai-ov-link" target="_blank" rel="noopener noreferrer"><span></span>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>');
        a.href = it.href;
        a.querySelector('span').textContent = it.linkLabel || 'See the listing';
        card.querySelector('.tai-ov-body').appendChild(a);
      }
      list.appendChild(card);
    });

    overlayReturn = document.activeElement;
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    overlay = ov;
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('is-in'); }); });
    ov.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeOverlay(); });
    ov.querySelector('.tai-ov-x').focus();
  }

  function hideNudge() {
    if (!nudge) return;
    var n = nudge;
    nudge = null;
    n.classList.remove('is-in');
    if (launcher) launcher.classList.remove('has-nudge');
    setTimeout(function () { n.remove(); }, 300);
  }

  /* Page nudges. Wix switches pages without reloading, so watch the path. */
  var pageTimer = null;
  var lastPath = null;
  function schedulePageNudge() {
    var path = location.pathname.toLowerCase();
    if (path === lastPath) return;
    lastPath = path;
    clearTimeout(pageTimer);
    hideNudge();
    for (var i = 0; i < PAGE_NUDGES.length; i++) {
      var rule = PAGE_NUDGES[i];
      if (rule[0] && path.indexOf(rule[0]) === -1) continue;
      var ms = rule[2] == null ? NUDGE_MS : rule[2] * 1000;
      var topic = rule[1];
      if (ms >= 1000) pageTimer = setTimeout(function () { showNudge(topic); }, ms);
      return;
    }
  }

  /* Section nudges: when a matching embed sits in view for a moment. */
  function watchSections() {
    if (!('IntersectionObserver' in window)) return;
    var timers = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var topic = en.target.__taiTopic;
        // Tall sections never reach a high ratio, so also accept "fills half the screen".
        var seen = en.isIntersecting &&
          (en.intersectionRatio >= 0.45 || en.intersectionRect.height >= window.innerHeight * 0.5);
        clearTimeout(timers.get(en.target));
        if (seen && canNudge(topic)) {
          timers.set(en.target, setTimeout(function () { showNudge(topic); }, SECTION_DWELL_MS));
        }
      });
    }, { threshold: [0, 0.25, 0.45, 0.6, 0.8] });

    function scan() {
      var frames = document.querySelectorAll('iframe[src]');
      for (var i = 0; i < frames.length; i++) {
        var f = frames[i];
        if (f.__taiTopic !== undefined) continue;
        f.__taiTopic = null;
        for (var j = 0; j < SECTION_NUDGES.length; j++) {
          if (f.src.indexOf(SECTION_NUDGES[j][0]) !== -1) { f.__taiTopic = SECTION_NUDGES[j][1]; io.observe(f); break; }
        }
      }
    }
    scan();
    setInterval(function () { scan(); schedulePageNudge(); }, 1500);
  }

  function initFloating() {
    var host = el('<div class="tai tai-float"></div>');
    document.body.appendChild(host);
    chat = new Chat(host, false);

    launcher = el(
      '<button class="tai tai-launcher" type="button" aria-label="Chat with Tanya’s AI coach">' +
        '<img src="' + AVATAR + '" alt="">' +
        '<span class="tai-launcher-badge">' + icon('chat') + '</span>' +
        '<span class="tai-launcher-label">Ask Tanya</span>' +
      '</button>'
    );
    document.body.appendChild(launcher);
    launcher.addEventListener('click', function () { stopNudges(); chat.open(); });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (overlay) { closeOverlay(); return; }
      if (chat.isOpen()) chat.close();
    });

    /* Embeds from our own GitHub Pages site can open the chat on a topic
       (e.g. "Ask Tanya AI about this book"). They ping first and only show
       their button once we answer, so it never appears without the widget. */
    var EMBED_ORIGIN = new URL(BASE, location.href).origin;

    /* Tell our embeds we're here, in case this script finished loading after
       they sent their ping (Wix loads iframes and custom code separately). */
    function announce() {
      var frames = document.querySelectorAll('iframe');
      for (var i = 0; i < frames.length; i++) {
        if (frames[i].src.indexOf(EMBED_ORIGIN) !== 0) continue;
        try { frames[i].contentWindow.postMessage({ tanyaAi: 'ready', can: ['open', 'overlay'] }, EMBED_ORIGIN); } catch (e) {}
      }
    }
    [0, 1500, 4000, 9000].forEach(function (ms) { setTimeout(announce, ms); });
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (e.origin !== EMBED_ORIGIN || !d || typeof d !== 'object' || !d.tanyaAi) return;
      // 'can' tells the embed which messages this version understands, so an
      // older cached widget never leaves a button doing nothing.
      if (d.tanyaAi === 'ping' && e.source) e.source.postMessage({ tanyaAi: 'ready', can: ['open', 'overlay'] }, '*');
      if (d.tanyaAi === 'overlay') showOverlay(d);
      if (d.tanyaAi === 'open') {
        var t = TOPICS[d.topic];
        stopNudges();
        if (t && !chat.history.length) chat.renderAll((t.opened || t.text) + '\n\nWhat’s on your mind?', t.starter);
        chat.open();
      }
    });

    if (NUDGE_MS >= 1000) { schedulePageNudge(); watchSections(); }
  }

  function init() {
    loadAssets();
    var inlineEl = INLINE_SEL ? document.querySelector(INLINE_SEL) : null;
    if (inlineEl) { chat = new Chat(inlineEl, true); chat.root.classList.add('is-open'); }
    else initFloating();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
