
const translations = {

    en: {
        home: "Home",
        find_jobs: "Find Jobs",
        employers: "For Employers",
        services: "Our Services",
        about: "About Us",
        login: "Login",
        get_started: "Get Started"
    },

    fr: {
        home: "Accueil",
        find_jobs: "Trouver un emploi",
        employers: "Pour les employeurs",
        services: "Nos services",
        about: "À propos",
        login: "Connexion",
        get_started: "Commencer"
    },

    rw: {
        home: "Ahabanza",
        find_jobs: "Shaka akazi",
        employers: "Abatanga akazi",
        services: "Serivisi zacu",
        about: "Abo turi bo",
        login: "Injira",
        get_started: "Tangira"
    }

};

function changeLanguage(language) {

    document.querySelectorAll("[data-i18n]").forEach(element => {

        const key = element.getAttribute("data-i18n");

        if (translations[language][key]) {
            element.textContent = translations[language][key];
        }

    });

    localStorage.setItem("kimo_language", language);
}

const languageSelect = document.getElementById("languageSelect");

const savedLanguage = localStorage.getItem("kimo_language") || "en";

languageSelect.value = savedLanguage;
changeLanguage(savedLanguage);

languageSelect.addEventListener("change", function () {
    changeLanguage(this.value);
});
