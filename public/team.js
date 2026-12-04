// Competence page: clicking a person's photo or name opens their details in a drop-down dialog.
(() => {
    const dialog = document.getElementById('team-dialog');
    if (!dialog || !dialog.showModal) return;
    const slot = name => dialog.querySelector(`[data-slot="${name}"]`);

    document.querySelectorAll('[data-team-open]').forEach(button => {
        button.addEventListener('click', () => {
            const card = button.closest('.team-card');
            slot('photo').innerHTML = card.querySelector('.team-photo').innerHTML;

            const name = slot('name');
            name.replaceChildren(card.querySelector('.team-name button').textContent.trim());
            const linkedin = card.querySelector('.team-linkedin');
            if (linkedin) name.append(linkedin.cloneNode(true));

            slot('role').textContent = card.querySelector('.team-role').textContent;
            slot('details').replaceChildren(card.querySelector('.team-details').content.cloneNode(true));
            dialog.showModal();
            document.documentElement.style.overflow = 'hidden';
        });
    });

    dialog.querySelector('.team-close').addEventListener('click', () => dialog.close());
    // Clicks on the backdrop land on the dialog element itself.
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
})();
