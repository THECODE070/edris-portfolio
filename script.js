// ── TYPEWRITER QUOTES ──
const arabicQuotes = [
    "الذكاء بدون تنفيذ مجرد أحلام يقظة.",
    "الذكاء الاصطناعي يُضخّم العقل البشري، والاستراتيجية تُضخّم الذكاء الاصطناعي.",
    "سرعة التنفيذ هي ما يُفرّق بين القادة والحالمين.",
    "الأمن السيبراني ليس مشكلة تقنية — إنه مشكلة قيادة.",
    "فكّر بعمق. قرّر بسرعة. نفّذ بإصرار.",
    "البيانات هي النفط الجديد. والاستراتيجية هي المصفاة.",
    "مقياس الذكاء هو القدرة على التغيير.",
    "الإنتاجية ليست مصادفة — إنها ثمرة الالتزام بالتميز.",
    "في عصر الذكاء الاصطناعي، الحكم الأصيل هو ميزتك التنافسية.",
    "التحول الرقمي ليس وجهة — إنه رحلة مستمرة.",
    "تحرّك بسرعة. وفكّر بسرعة أكبر.",
    "القيادة لا تعني امتلاك كل الإجابات — بل طرح الأسئلة الأفضل.",
    "أكثر أصولك قيمةً ليست بياناتك — بل قدرتك على التصرف بناءً عليها.",
    "الأمن ليس منتجاً — إنه عملية.",
    "الكفاءة تعني أداء الأشياء صحيحاً. والفاعلية تعني أداء الأشياء الصحيحة.",
    "القادة العظماء لا يسعون إلى القيادة — بل يسعون إلى إحداث الفارق.",
    "وضوح الفكر هو المزية التنافسية الأعلى قيمةً.",
    "التفكير المنهجي هو ما يُفرّق الاستراتيجيين عن التقنيين.",
    "أتمت الروتيني. وسرّع الاستثنائي.",
    "الفجوة بين الرؤية والتنفيذ هي حيث تموت معظم الاستراتيجيات.",
    "الأداء لا يعني العمل بجدٍّ أكبر — بل التفكير بذكاء أعمق.",
    "كل مشكلة هي في جوهرها مشكلة بيانات.",
    "ما لا يُقاس لا يُحسَّن.",
    "خير الأيام ما استُعِدَّ له من أمس.",
    "القرار الجيد في وقته يساوي عشرة قرارات متأخرة مثالية.",
];

const isArabic = document.documentElement.lang === 'ar';

const quotes = isArabic ? arabicQuotes : [
    "Intelligence without execution is daydreaming.",
    "The best way to predict the future is to create it.",
    "AI amplifies human intelligence. Strategy amplifies AI.",
    "Speed of execution separates leaders from dreamers.",
    "Cybersecurity is not a technology problem — it is a leadership problem.",
    "Think deeply. Decide quickly. Execute relentlessly.",
    "Data is the new oil. Strategy is the refinery.",
    "The measure of intelligence is the ability to change.",
    "Productivity is never an accident. It is the result of commitment to excellence.",
    "In a world of artificial intelligence, authentic judgment is your edge.",
    "The digital transformation is not a destination — it is a continuous journey.",
    "Move fast. Think faster.",
    "Leadership is not about having all the answers — it is about asking better questions.",
    "Your most valuable asset is not your data. It is your ability to act on it.",
    "Security is not a product. It is a process.",
    "The future belongs to those who prepare for it today.",
    "Efficiency is doing things right. Effectiveness is doing the right things.",
    "Great leaders don't set out to be leaders. They set out to make a difference.",
    "Every problem is a data problem in disguise.",
    "Clarity of thought is the ultimate competitive advantage.",
    "Systems thinking separates strategists from technicians.",
    "The gap between vision and execution is where most strategies die.",
    "Automate the routine. Accelerate the exceptional.",
    "In the age of AI, curiosity is the most valuable skill.",
    "Performance is not about working harder — it is about thinking smarter.",
];

(function initQuotes() {
    const el = document.getElementById('heroQuote');
    if (!el) return;

    // Fisher-Yates shuffle
    function shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    let pool = shuffle(quotes);
    let qIndex = 0;
    let charIndex = 0;
    let deleting = false;

    const TYPE_SPEED   = 42;   // ms per character while typing
    const DELETE_SPEED = 22;   // ms per character while deleting
    const HOLD_MS      = 3000; // pause after fully typed
    const GAP_MS       = 380;  // pause before next quote starts

    function tick() {
        const current = pool[qIndex];

        if (!deleting) {
            charIndex++;
            el.textContent = current.slice(0, charIndex);

            if (charIndex === current.length) {
                // Fully typed — hold then start deleting
                setTimeout(() => { deleting = true; tick(); }, HOLD_MS);
                return;
            }
            setTimeout(tick, TYPE_SPEED);
        } else {
            charIndex--;
            el.textContent = current.slice(0, charIndex);

            if (charIndex === 0) {
                // Fully deleted — move to next quote
                deleting = false;
                qIndex++;
                if (qIndex >= pool.length) {
                    pool = shuffle(quotes);
                    qIndex = 0;
                }
                setTimeout(tick, GAP_MS);
                return;
            }
            setTimeout(tick, DELETE_SPEED);
        }
    }

    // Start after a short initial delay
    setTimeout(tick, 1200);
}());

// Navbar scroll
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
    highlightNav();
});

// Mobile menu
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
navToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
});

document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// Active nav highlight
const sections = document.querySelectorAll('section[id]');
function highlightNav() {
    let current = '';
    sections.forEach(s => {
        if (window.scrollY >= s.offsetTop - 180) current = s.id;
    });
    document.querySelectorAll('.nav-links a').forEach(a => {
        a.classList.toggle('active', a.getAttribute('href') === `#${current}`);
    });
}

// Counter animation
function animateCount(el) {
    const target = parseInt(el.dataset.target);
    const duration = 1800;
    const start = performance.now();
    const update = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.floor(ease * target);
        if (p < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
}

// Reveal on scroll
const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
            setTimeout(() => entry.target.classList.add('visible'), i * 80);
            revealObs.unobserve(entry.target);
        }
    });
}, { threshold: 0.08 });

document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

// Counters trigger
const statsObs = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
        document.querySelectorAll('.count').forEach(animateCount);
        statsObs.disconnect();
    }
}, { threshold: 0.5 });

const heroStats = document.querySelector('.hero-stats');
if (heroStats) statsObs.observe(heroStats);

// Language bars
const langObs = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
        document.querySelectorAll('.lang-fill').forEach(bar => {
            bar.style.width = bar.dataset.width + '%';
        });
        langObs.disconnect();
    }
}, { threshold: 0.3 });

const langWrap = document.querySelector('.languages-wrap');
if (langWrap) langObs.observe(langWrap);
