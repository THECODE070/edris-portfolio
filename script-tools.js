// ── AI TOOLS PAGE — script-tools.js ──

const API_URL = '/.netlify/functions/generate';

// ── TAB SWITCHING ──
document.querySelectorAll('.tool-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        const target = tab.dataset.tool;

        document.querySelectorAll('.tool-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tool-panel').forEach(p => p.classList.remove('active'));

        tab.classList.add('active');
        document.getElementById('panel-' + target).classList.add('active');
    });
});

// ── LANGUAGE TOGGLE PILLS ──
document.querySelectorAll('.lang-toggle').forEach(group => {
    const radios = group.querySelectorAll('input[type="radio"]');
    const labels = group.querySelectorAll('label');

    function syncLabels() {
        radios.forEach((r, i) => {
            labels[i].classList.toggle('selected', r.checked);
        });
    }

    radios.forEach(r => r.addEventListener('change', syncLabels));
    syncLabels(); // init
});

// ── NAVBAR SCROLL ──
const navbar = document.getElementById('navbar');
if (navbar) {
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 60);
    });
}

// ── MOBILE MENU ──
const navToggle = document.getElementById('navToggle');
const navLinks  = document.getElementById('navLinks');
if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
    document.querySelectorAll('.nav-links a').forEach(a => {
        a.addEventListener('click', () => navLinks.classList.remove('open'));
    });
}

// ── OUTPUT STATE MANAGER ──
function setOutputState(panelId, state, text = '') {
    const panel      = document.getElementById('panel-' + panelId);
    const placeholder = panel.querySelector('.output-placeholder');
    const loading    = panel.querySelector('.output-loading');
    const result     = panel.querySelector('.output-result');
    const dot        = panel.querySelector('.output-header-title span');
    const copyBtn    = panel.querySelector('.btn-copy');

    placeholder.style.display = 'none';
    loading.style.display     = 'none';
    result.style.display      = 'none';

    if (state === 'placeholder') {
        placeholder.style.display = 'flex';
        dot.classList.remove('live');
        copyBtn.style.display = 'none';
    } else if (state === 'loading') {
        loading.style.display = 'flex';
        dot.classList.add('live');
        copyBtn.style.display = 'none';
    } else if (state === 'result') {
        result.style.display  = 'block';
        dot.classList.add('live');
        copyBtn.style.display = 'flex';
        result.innerHTML = renderMarkdown(text);
    }
}

// ── SIMPLE MARKDOWN RENDERER ──
function renderMarkdown(text) {
    // Escape HTML first
    let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    // Tables: | col | col | ... rows
    html = html.replace(/(\|.+\|\n?)+/g, match => {
        const rows = match.trim().split('\n').filter(r => r.trim());
        let table = '<table>';
        rows.forEach((row, i) => {
            // Skip separator rows like |---|---|
            if (/^\|[-| :]+\|$/.test(row.trim())) return;
            const cells = row.split('|').slice(1, -1).map(c => c.trim());
            const tag = i === 0 ? 'th' : 'td';
            table += '<tr>' + cells.map(c => `<${tag}>${c}</${tag}>`).join('') + '</tr>';
        });
        table += '</table>';
        return table;
    });

    // H2 headings: ## Heading
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');

    // Bold: **text**
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Unordered list items: - item or * item
    html = html.replace(/^[*-] (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, match => '<ul>' + match + '</ul>');

    // Numbered list: 1. item
    html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

    // Preserve line breaks
    html = html.replace(/\n/g, '<br>');
    // Clean up <br> inside block elements
    html = html.replace(/<br>\s*(<\/?(?:ul|ol|li|h2|table|tr|th|td)[^>]*>)/g, '$1');
    html = html.replace(/(<\/?(?:ul|ol|li|h2|table|tr|th|td)[^>]*>)\s*<br>/g, '$1');

    return html;
}

// ── COPY TO CLIPBOARD ──
document.querySelectorAll('.btn-copy').forEach(btn => {
    btn.addEventListener('click', () => {
        const panelId = btn.closest('.tool-panel').id.replace('panel-', '');
        const resultEl = document.querySelector(`#panel-${panelId} .output-result`);
        const text = resultEl ? resultEl.innerText : '';

        navigator.clipboard.writeText(text).then(() => {
            btn.classList.add('copied');
            const span = btn.querySelector('.copy-label');
            const orig = span.textContent;
            span.textContent = 'Copied!';
            setTimeout(() => {
                btn.classList.remove('copied');
                span.textContent = orig;
            }, 2000);
        });
    });
});

// ── API CALL ──
async function callAPI(tool, data, panelId, btn) {
    setOutputState(panelId, 'loading');
    btn.disabled = true;
    const spinner = btn.querySelector('.spinner');
    const btnText = btn.querySelector('.btn-text');
    spinner.style.display = 'block';
    if (btnText) btnText.style.display = 'none';

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tool, data })
        });

        let json;
        const text = await res.text();
        try {
            json = JSON.parse(text);
        } catch {
            throw new Error(`Server error (${res.status}). Please check back shortly.`);
        }

        if (!res.ok || json.error) {
            throw new Error(json.error || 'Request failed');
        }

        setOutputState(panelId, 'result', json.result);

    } catch (err) {
        setOutputState(panelId, 'result', `⚠️ Error: ${err.message}\n\nPlease try again.`);
    } finally {
        btn.disabled = false;
        spinner.style.display = 'none';
        if (btnText) btnText.style.display = 'inline';
    }
}

// ── TOOL 1: EMAIL WRITER ──
const emailForm = document.getElementById('form-email');
if (emailForm) {
    emailForm.addEventListener('submit', e => {
        e.preventDefault();
        const f = emailForm;
        const data = {
            senderName:    f.querySelector('[name="senderName"]').value.trim(),
            senderRole:    f.querySelector('[name="senderRole"]').value.trim(),
            recipientName: f.querySelector('[name="recipientName"]').value.trim(),
            recipientRole: f.querySelector('[name="recipientRole"]').value.trim(),
            purpose:       f.querySelector('[name="purpose"]').value.trim(),
            keyPoints:     f.querySelector('[name="keyPoints"]').value.trim(),
            tone:          f.querySelector('[name="tone"]').value,
            language:      f.querySelector('[name="language"]:checked')?.value || 'en',
        };
        if (!data.purpose || !data.keyPoints) return;
        callAPI('email', data, 'email', f.querySelector('.btn-generate'));
    });
}

// ── TOOL 2: MEETING SUMMARY ──
const meetingForm = document.getElementById('form-meeting');
if (meetingForm) {
    meetingForm.addEventListener('submit', e => {
        e.preventDefault();
        const f = meetingForm;
        const data = {
            title:     f.querySelector('[name="title"]').value.trim(),
            date:      f.querySelector('[name="date"]').value,
            attendees: f.querySelector('[name="attendees"]').value.trim(),
            notes:     f.querySelector('[name="notes"]').value.trim(),
            language:  f.querySelector('[name="language"]:checked')?.value || 'en',
        };
        if (!data.notes) return;
        callAPI('meeting', data, 'meeting', f.querySelector('.btn-generate'));
    });
}

// ── TOOL 3: LINKEDIN POST ──
const linkedinForm = document.getElementById('form-linkedin');
if (linkedinForm) {
    linkedinForm.addEventListener('submit', e => {
        e.preventDefault();
        const f = linkedinForm;
        const data = {
            topic:    f.querySelector('[name="topic"]').value.trim(),
            hook:     f.querySelector('[name="hook"]').value.trim(),
            tone:     f.querySelector('[name="tone"]').value,
            hashtags: f.querySelector('[name="hashtags"]').value,
            language: f.querySelector('[name="language"]:checked')?.value || 'en',
        };
        if (!data.topic) return;
        callAPI('linkedin', data, 'linkedin', f.querySelector('.btn-generate'));
    });
}
