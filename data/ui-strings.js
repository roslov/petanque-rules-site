// Localized UI chrome strings for UK, EN, and FR.
(function (root) {
  'use strict';

  var strings = {
    uk: {
      siteTitle: 'Правила петанку',
      siteSubtitle: 'Офіційні правила FIPJP — українською, англійською та французькою',
      searchPlaceholder: 'Пошук за статтями та текстом…',
      searchClear: 'Очистити пошук',
      noResults: 'За вашим запитом статей не знайдено.',
      tocTitle: 'Зміст',
      menuOpen: 'Відкрити меню',
      menuClose: 'Закрити меню',
      prevArticle: 'Попередня стаття',
      nextArticle: 'Наступна стаття',
      compareToggle: 'Порівняти мови',
      compareExit: 'Вийти з порівняння',
      compareHint: 'Оберіть дві мови для паралельного перегляду статей.',
      compareSelectLanguages: 'Мови для порівняння',
      copyLink: 'Копіювати посилання',
      linkCopied: 'Посилання скопійовано',
      languageLabel: 'Мова',
      articleLabel: 'Стаття',
      sourceAttribution: 'Джерело: roslov/petanque-rules (FIPJP)',
      developerAttribution: 'Розробив Олександр Рослов',
      lastUpdated: 'Останнє оновлення:',
      skipToContent: 'Перейти до змісту',
      languages: {
        uk: 'Українська',
        en: 'English',
        fr: 'Français'
      }
    },
    en: {
      siteTitle: 'Pétanque Rules',
      siteSubtitle: 'Official FIPJP rules — Ukrainian, English, and French',
      searchPlaceholder: 'Search articles and rule text…',
      searchClear: 'Clear search',
      noResults: 'No articles matched your search.',
      tocTitle: 'Contents',
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
      prevArticle: 'Previous article',
      nextArticle: 'Next article',
      compareToggle: 'Compare languages',
      compareExit: 'Exit compare',
      compareHint: 'Select two languages to read articles side by side.',
      compareSelectLanguages: 'Languages to compare',
      copyLink: 'Copy link',
      linkCopied: 'Link copied',
      languageLabel: 'Language',
      articleLabel: 'Article',
      sourceAttribution: 'Source: roslov/petanque-rules (FIPJP)',
      developerAttribution: 'Developed by Oleksandr Roslov',
      lastUpdated: 'Last updated:',
      skipToContent: 'Skip to content',
      languages: {
        uk: 'Українська',
        en: 'English',
        fr: 'Français'
      }
    },
    fr: {
      siteTitle: 'Règlement de pétanque',
      siteSubtitle: 'Règlement officiel FIPJP — ukrainien, anglais et français',
      searchPlaceholder: 'Rechercher dans les articles…',
      searchClear: 'Effacer la recherche',
      noResults: 'Aucun article ne correspond à votre recherche.',
      tocTitle: 'Sommaire',
      menuOpen: 'Ouvrir le menu',
      menuClose: 'Fermer le menu',
      prevArticle: 'Article précédent',
      nextArticle: 'Article suivant',
      compareToggle: 'Comparer les langues',
      compareExit: 'Quitter la comparaison',
      compareHint: 'Sélectionnez deux langues pour afficher les articles côte à côte.',
      compareSelectLanguages: 'Langues à comparer',
      copyLink: 'Copier le lien',
      linkCopied: 'Lien copié',
      languageLabel: 'Langue',
      articleLabel: 'Article',
      sourceAttribution: 'Source : roslov/petanque-rules (FIPJP)',
      developerAttribution: 'Développé par Oleksandr Roslov',
      lastUpdated: 'Dernière mise à jour :',
      skipToContent: 'Aller au contenu',
      languages: {
        uk: 'Українська',
        en: 'English',
        fr: 'Français'
      }
    }
  };

  if (typeof root !== 'undefined') {
    root.PETANQUE_UI_STRINGS = strings;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = strings;
  }
})(typeof window !== 'undefined' ? window : globalThis);
