const commands = [
    "open gpt",
    "find github",
    "save session work",
    "close youtube"
];

let currentCommandIndex = 0;
let currentCharIndex = 0;
const commandText = document.getElementById('command-text');

function typeCommand() {
    const command = commands[currentCommandIndex];
    if (currentCharIndex < command.length) {
        commandText.textContent += command[currentCharIndex];
        currentCharIndex++;
        setTimeout(typeCommand, 100);
    } else {
        setTimeout(() => {
            commandText.textContent = '';
            currentCharIndex = 0;
            currentCommandIndex = (currentCommandIndex + 1) % commands.length;
            typeCommand();
        }, 2000);
    }
}

typeCommand();

// Theme toggle
const themeToggle = document.getElementById('theme-toggle');
const body = document.body;

const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
    body.classList.add('dark');
    themeToggle.textContent = '☀️ Light';
} else {
    themeToggle.textContent = '🌙 Dark';
}

themeToggle.addEventListener('click', () => {
    body.classList.toggle('dark');
    const isDark = body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    themeToggle.textContent = isDark ? '☀️ Light' : '🌙 Dark';
});