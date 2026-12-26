const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0
});

function formatRupiahRingkas(value) {
    const amount = Math.abs(value);
    for (const [unit, suffix] of [[1e9, 'M'], [1e6, 'jt'], [1e3, 'rb']]) {
        if (amount >= unit) return 'Rp' + (amount / unit).toFixed(1).replace(/\.0$/, '') + suffix;
    }
    return 'Rp' + amount;
}

function financialScore({ balance, income, expense }) {
    let score = balance > 0 ? 40 : 0;
    if (balance > income * 0.2) score += 30;
    if (expense < income * 0.5) score += 20;
    if (expense < income * 0.2) score += 10;
    return score;
}

async function renderFinanceSummary(updateScore) {
    const balances = document.querySelectorAll('#balance, .balance-value');
    try {
        const response = await apiFetch('/finance/balance');
        if (!response.ok) throw new Error('Gagal memuat saldo');
        const summary = await response.json();
        updateScore(financialScore(summary));
        for (const el of balances) {
            el.textContent = rupiahFormatter.format(summary.balance);
            el.classList.remove('text-gray-400');
            el.classList.toggle('text-red-400', summary.balance < 0);
            el.classList.toggle('text-green-400', summary.balance >= 0);
        }
        document.getElementById('targetAmount').textContent = '+' + formatRupiahRingkas(summary.target);
        document.getElementById('totalPemasukan').textContent = '+' + formatRupiahRingkas(summary.income);
        document.getElementById('totalPengeluaran').textContent = '-' + formatRupiahRingkas(summary.expense);
    } catch (error) {
        for (const el of balances) el.textContent = 'Saldo gagal dimuat';
        for (const id of ['targetAmount', 'totalPemasukan', 'totalPengeluaran']) {
            document.getElementById(id).textContent = '—';
        }
    }
}
