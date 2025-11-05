interface Translation {
  [key: string]: string | Translation;
}

interface Locale {
  code: string;
  name: string;
  translations: Translation;
}

export class TranslationService {
  private locales: Map<string, Locale>;
  private defaultLocale: string = 'en';
  private currentLocale: string = 'en';

  constructor() {
    this.locales = new Map();
    this.initializeLocales();
  }

  private initializeLocales(): void {
    this.addLocale('en', 'English', {
      common: {
        welcome: 'Welcome',
        login: 'Login',
        logout: 'Logout',
        signup: 'Sign Up',
        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        edit: 'Edit',
        search: 'Search',
        loading: 'Loading...',
        error: 'An error occurred'
      },
      actions: {
        title: 'Climate Actions',
        complete: 'Complete Action',
        carbonSaved: 'Carbon Saved',
        points: 'Points'
      },
      challenges: {
        title: 'Challenges',
        join: 'Join Challenge',
        leave: 'Leave Challenge',
        participants: 'Participants',
        reward: 'Reward'
      },
      marketplace: {
        title: 'Marketplace',
        buy: 'Buy',
        sell: 'Sell',
        price: 'Price',
        listing: 'Listing'
      }
    });

    this.addLocale('es', 'Español', {
      common: {
        welcome: 'Bienvenido',
        login: 'Iniciar sesión',
        logout: 'Cerrar sesión',
        signup: 'Registrarse',
        save: 'Guardar',
        cancel: 'Cancelar',
        delete: 'Eliminar',
        edit: 'Editar',
        search: 'Buscar',
        loading: 'Cargando...',
        error: 'Ocurrió un error'
      },
      actions: {
        title: 'Acciones Climáticas',
        complete: 'Completar Acción',
        carbonSaved: 'Carbono Ahorrado',
        points: 'Puntos'
      },
      challenges: {
        title: 'Desafíos',
        join: 'Unirse al Desafío',
        leave: 'Abandonar Desafío',
        participants: 'Participantes',
        reward: 'Recompensa'
      },
      marketplace: {
        title: 'Mercado',
        buy: 'Comprar',
        sell: 'Vender',
        price: 'Precio',
        listing: 'Listado'
      }
    });

    this.addLocale('fr', 'Français', {
      common: {
        welcome: 'Bienvenue',
        login: 'Connexion',
        logout: 'Déconnexion',
        signup: 'S\'inscrire',
        save: 'Enregistrer',
        cancel: 'Annuler',
        delete: 'Supprimer',
        edit: 'Modifier',
        search: 'Rechercher',
        loading: 'Chargement...',
        error: 'Une erreur s\'est produite'
      },
      actions: {
        title: 'Actions Climatiques',
        complete: 'Terminer l\'Action',
        carbonSaved: 'Carbone Économisé',
        points: 'Points'
      },
      challenges: {
        title: 'Défis',
        join: 'Rejoindre le Défi',
        leave: 'Quitter le Défi',
        participants: 'Participants',
        reward: 'Récompense'
      },
      marketplace: {
        title: 'Marché',
        buy: 'Acheter',
        sell: 'Vendre',
        price: 'Prix',
        listing: 'Annonce'
      }
    });
  }

  addLocale(code: string, name: string, translations: Translation): void {
    this.locales.set(code, { code, name, translations });
  }

  setLocale(code: string): boolean {
    if (this.locales.has(code)) {
      this.currentLocale = code;
      return true;
    }
    return false;
  }

  getLocale(): string {
    return this.currentLocale;
  }

  translate(key: string, locale?: string): string {
    const targetLocale = locale || this.currentLocale;
    const localeData = this.locales.get(targetLocale);
    
    if (!localeData) {
      return key;
    }

    const keys = key.split('.');
    let value: any = localeData.translations;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return key;
      }
    }

    return typeof value === 'string' ? value : key;
  }

  t(key: string, locale?: string): string {
    return this.translate(key, locale);
  }

  getAvailableLocales(): Array<{ code: string; name: string }> {
    return Array.from(this.locales.values()).map(locale => ({
      code: locale.code,
      name: locale.name
    }));
  }

  hasTranslation(key: string, locale?: string): boolean {
    const targetLocale = locale || this.currentLocale;
    const localeData = this.locales.get(targetLocale);
    
    if (!localeData) {
      return false;
    }

    const keys = key.split('.');
    let value: any = localeData.translations;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return false;
      }
    }

    return typeof value === 'string';
  }

  translateWithVariables(key: string, variables: Record<string, string>, locale?: string): string {
    let translation = this.translate(key, locale);
    
    Object.entries(variables).forEach(([varKey, varValue]) => {
      translation = translation.replace(`{{${varKey}}}`, varValue);
    });

    return translation;
  }

  pluralize(key: string, count: number, locale?: string): string {
    const pluralKey = count === 1 ? `${key}.singular` : `${key}.plural`;
    return this.translate(pluralKey, locale);
  }
}
