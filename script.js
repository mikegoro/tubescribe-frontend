document.addEventListener('DOMContentLoaded', () => {
    const transcribeForm = document.getElementById('transcribeForm');
    const youtubeUrl = document.getElementById('youtubeUrl');
    const submitBtn = document.getElementById('submitBtn');
    const loadingState = document.getElementById('loadingState');
    const progressBar = document.getElementById('progressBar');
    const loadingPercent = document.getElementById('loadingPercent');
    const errorNotice = document.getElementById('errorNotice');
    const errorText = document.getElementById('errorText');
    const resultContainer = document.getElementById('resultContainer');
    const transcriptBox = document.getElementById('transcriptBox');

    const tabPlain = document.getElementById('tabPlain');
    const tabTimestamps = document.getElementById('tabTimestamps');
    const copyBtn = document.getElementById('copyBtn');
    const copyBtnText = document.getElementById('copyBtnText');
    const downloadBtn = document.getElementById('downloadBtn');
    const wordCountBadge = document.getElementById('wordCountBadge');
    const mockToggle = document.getElementById('mockToggle');

    let activeText = '';
    let plainTextData = '';
    let formattedTextData = '';
    let currentVideoId = '';

    let progressInterval = null;

    // Tabs
    tabPlain.addEventListener('click', () => {
        setTabActive(tabPlain, tabTimestamps);
        activeText = plainTextData;
        transcriptBox.innerText = activeText;
    });

    tabTimestamps.addEventListener('click', () => {
        setTabActive(tabTimestamps, tabPlain);
        activeText = formattedTextData;
        transcriptBox.innerText = activeText;
    });

    function setTabActive(activeTab, inactiveTab) {
        activeTab.className =
            "px-3 py-1.5 text-xs font-bold rounded-md bg-white text-brand-text shadow-sm transition-all-custom cursor-pointer";
        inactiveTab.className =
            "px-3 py-1.5 text-xs font-semibold rounded-md text-teal-700 hover:text-brand-text transition-all-custom cursor-pointer";
    }

    // Clipboard
    copyBtn.addEventListener('click', async () => {
        if (!activeText) return;
        try {
            await navigator.clipboard.writeText(activeText);
            copyBtnText.innerText = "Copied!";
            setTimeout(() => (copyBtnText.innerText = "Copy Text"), 2000);
        } catch (err) {
            console.error(err);
        }
    });

    // Download
    downloadBtn.addEventListener('click', () => {
        if (!activeText) return;

        const blob = new Blob([activeText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `tubescribe_${currentVideoId || 'transcript'}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        URL.revokeObjectURL(url);
    });

    // YouTube ID
    function getYoutubeId(url) {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return match && match[2].length === 11 ? match[2] : null;
    }

    // Submit
    transcribeForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const urlVal = youtubeUrl.value.trim();

        resultContainer.classList.add('hidden');
        errorNotice.classList.add('hidden');

        const vidId = getYoutubeId(urlVal);

        if (!vidId && !mockToggle.checked) {
            showError("Invalid YouTube URL.");
            return;
        }

        currentVideoId = vidId || 'demo';

        loadingState.classList.remove('hidden');
        submitBtn.disabled = true;
        submitBtn.classList.add('opacity-50', 'cursor-not-allowed');

        progressBar.style.width = '0%';
        loadingPercent.innerText = '0%';

        if (mockToggle.checked) {
            runMockSequence();
        } else {
            runApiSequence(urlVal);
        }
    });

    // ✅ FIXED PROGRESS SYSTEM (smooth + stable)
    function startProgressAnimation(duration, target, callback) {
        if (progressInterval) clearInterval(progressInterval);

        const start = parseFloat(progressBar.style.width) || 0;
        const startTime = Date.now();

        progressInterval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const t = Math.min(elapsed / duration, 1);

            const value = start + (target - start) * t;

            progressBar.style.width = value + "%";
            loadingPercent.innerText = Math.round(value) + "%";

            if (t >= 1) {
                clearInterval(progressInterval);
                progressInterval = null;
                if (callback) callback();
            }
        }, 16);
    }

    // Mock
    function runMockSequence() {
        startProgressAnimation(2000, 100, () => {
            setTimeout(() => {
                submitBtn.disabled = false;
                submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                loadingState.classList.add('hidden');

                plainTextData = "Mock transcript...";
                formattedTextData = "[00:01] Mock transcript...";

                displayResults();
            }, 300);
        });
    }

    // API
    async function runApiSequence(urlVal) {
        startProgressAnimation(1800, 75);

        const apiBase = 'https://tubescribe-backend.onrender.com';

        try {
            const response = await fetch(
                `${apiBase}/api/transcript?url=${encodeURIComponent(urlVal)}`
            );

            const data = await response.json();

            if (data.success) {
                startProgressAnimation(300, 100, () => {
                    setTimeout(() => {
                        submitBtn.disabled = false;
                        submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                        loadingState.classList.add('hidden');

                        plainTextData = data.plain_text;
                        formattedTextData = data.formatted_text;

                        displayResults();
                    }, 200);
                });
            } else {
                resetUI();
                showError(data.error || "Failed to fetch transcript.");
            }
        } catch (err) {
            resetUI();
            showError("Backend not reachable. Make sure Flask is running.");
        }
    }

    function resetUI() {
        submitBtn.disabled = false;
        submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        loadingState.classList.add('hidden');
    }

    function displayResults() {
        setTabActive(tabPlain, tabTimestamps);
        activeText = plainTextData;
        transcriptBox.innerText = activeText;

        const wordCount = activeText.trim().split(/\s+/).length;
        wordCountBadge.innerText = `Words: ${wordCount}`;

        resultContainer.classList.remove('hidden');

        setTimeout(() => {
            resultContainer.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    }

    function showError(msg) {
        errorText.innerText = msg;
        errorNotice.classList.remove('hidden');
    }
});