// Menu mobile : bouton burger, sous-menus dépliables, fermeture avec Échap.
(() => {
  const burger = document.querySelector('.burger');
  const navigation = document.getElementById('navigation');
  if (!burger || !navigation) return;

  const ouvrir = (etat) => {
    burger.setAttribute('aria-expanded', String(etat));
    navigation.classList.toggle('ouverte', etat);
  };

  burger.addEventListener('click', () => ouvrir(burger.getAttribute('aria-expanded') !== 'true'));

  navigation.querySelectorAll('.sous-menu__bouton').forEach((bouton) => {
    bouton.addEventListener('click', () => {
      bouton.setAttribute('aria-expanded', String(bouton.getAttribute('aria-expanded') !== 'true'));
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
      ouvrir(false);
      burger.focus();
    }
  });
})();
