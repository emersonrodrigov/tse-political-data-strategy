import type { UserProfile } from '../../types/user';
import type { Base44Pessoa, Base44Atendimento } from '../../types/base44';

const BASE_URL = 'https://app.base44.com/api/apps';

export const base44Service = {
    async listPessoas(profile: UserProfile): Promise<Base44Pessoa[]> {
        if (!profile.base44AppId || !profile.base44ApiKey) return [];

        try {
            const response = await fetch(`${BASE_URL}/${profile.base44AppId}/entities/Pessoa`, {
                headers: {
                    'api_key': profile.base44ApiKey,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) return [];
            const data = await response.json();
            // Base44 API may return data directly as an array or inside a 'data' or 'response' property
            return Array.isArray(data) ? data : (data.data || data.response || []);
        } catch (e) {
            console.error('[Hub Gabinete - IA] Error listing pessoas:', e);
            return [];
        }
    },

    async listAtendimentos(profile: UserProfile): Promise<Base44Atendimento[]> {
        if (!profile.base44AppId || !profile.base44ApiKey) return [];

        try {
            const response = await fetch(`${BASE_URL}/${profile.base44AppId}/entities/Atendimento`, {
                headers: {
                    'api_key': profile.base44ApiKey,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) return [];
            const data = await response.json();
            return Array.isArray(data) ? data : (data.data || data.response || []);
        } catch (e) {
            console.error('[Hub Gabinete - IA] Error listing atendimentos:', e);
            return [];
        }
    },

    async createPessoa(profile: UserProfile, data: Partial<Base44Pessoa>): Promise<string | null> {
        if (!profile.base44AppId || !profile.base44ApiKey) return null;

        try {
            const response = await fetch(`${BASE_URL}/${profile.base44AppId}/entities/Pessoa`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'api_key': profile.base44ApiKey
                },
                body: JSON.stringify(data)
            });
            if (!response.ok) return null;
            const result = await response.json();
            return result.id || result._id || null;
        } catch (e) {
            console.error('[Hub Gabinete - IA] Error creating pessoa:', e);
            return null;
        }
    },

    async updatePessoa(profile: UserProfile, id: string, data: Partial<Base44Pessoa>): Promise<boolean> {
        if (!profile.base44AppId || !profile.base44ApiKey) return false;

        try {
            const response = await fetch(`${BASE_URL}/${profile.base44AppId}/entities/Pessoa/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'api_key': profile.base44ApiKey
                },
                body: JSON.stringify(data)
            });
            if (response.ok) this.invalidateCache();
            return response.ok;
        } catch (e) {
            console.error('[Hub Gabinete - IA] Error updating pessoa:', e);
            return false;
        }
    },

    async createAtendimento(profile: UserProfile, data: Partial<Base44Atendimento>): Promise<string | null> {
        if (!profile.base44AppId || !profile.base44ApiKey) return null;

        try {
            const response = await fetch(`${BASE_URL}/${profile.base44AppId}/entities/Atendimento`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'api_key': profile.base44ApiKey
                },
                body: JSON.stringify(data)
            });
            if (!response.ok) return null;
            const result = await response.json();
            return result.id || result._id || null;
        } catch (e) {
            console.error('[Hub Gabinete - IA] Error creating atendimento:', e);
            return null;
        }
    },

    async updateAtendimento(profile: UserProfile, id: string, data: Partial<Base44Atendimento>): Promise<boolean> {
        if (!profile.base44AppId || !profile.base44ApiKey) return false;

        try {
            const response = await fetch(`${BASE_URL}/${profile.base44AppId}/entities/Atendimento/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'api_key': profile.base44ApiKey
                },
                body: JSON.stringify(data)
            });
            if (response.ok) this.invalidateCache();
            return response.ok;
        } catch (e) {
            console.error('[Hub Gabinete - IA] Error updating atendimento:', e);
            return false;
        }
    },

    async listPortalConfigs(profile: UserProfile): Promise<any[]> {
        if (!profile.base44AppId || !profile.base44ApiKey) return [];

        try {
            const response = await fetch(`${BASE_URL}/${profile.base44AppId}/entities/PortalLiderancaConfig`, {
                headers: {
                    'api_key': profile.base44ApiKey,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) return [];
            const data = await response.json();
            return Array.isArray(data) ? data : (data.data || data.response || []);
        } catch (e) {
            console.error('[Hub Gabinete - IA] Error listing portal configs:', e);
            return [];
        }
    },

    async savePortalConfig(profile: UserProfile, data: any): Promise<boolean> {
        if (!profile.base44AppId || !profile.base44ApiKey) return false;

        try {
            const method = data.id ? 'PUT' : 'POST';
            const url = data.id
                ? `${BASE_URL}/${profile.base44AppId}/entities/PortalLiderancaConfig/${data.id}`
                : `${BASE_URL}/${profile.base44AppId}/entities/PortalLiderancaConfig`;

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'api_key': profile.base44ApiKey
                },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                this.invalidateCache();
            }
            return response.ok;
        } catch (e) {
            console.error('[Hub Gabinete - IA] Error saving portal config:', e);
            return false;
        }
    },

    invalidateCache() {
        this._cache = null;
        this._cacheTime = 0;
        console.log('[Hub Gabinete - IA] Cache invalidated');
    },

    // Simple cache to avoid redundant API calls within the same session
    _cache: null as any,
    _cacheTime: 0,

    async getBase44Summary(profile: UserProfile): Promise<{
        voterCounts: Record<string, number>;
        attendanceCounts: Record<string, number>;
        photoUrls: Record<string, string>;
        metas: Record<string, { cadastros: number; atendimentos: number }>;
    }> {
        if (!profile.base44AppId || !profile.base44ApiKey) {
            return { voterCounts: {}, attendanceCounts: {}, photoUrls: {}, metas: {} };
        }

        // Cache for 2 minutes
        if (this._cache && (Date.now() - this._cacheTime < 120000)) {
            return this._cache;
        }

        try {
            const [pessoas, atendimentos, portalConfigs] = await Promise.all([
                this.listPessoas(profile),
                this.listAtendimentos(profile),
                this.listPortalConfigs(profile)
            ]);

            const idToName: Record<string, string> = {};
            const photoUrls: Record<string, string> = {};

            pessoas.forEach(p => {
                const tipo = p.tipo?.toLowerCase();
                const isTarget = tipo && (
                    tipo === 'lideranca' ||
                    tipo === 'coordenador' ||
                    tipo === 'cordenador' ||
                    tipo === 'responsavel' ||
                    tipo === 'assessor' ||
                    tipo === 'assessor parlamentar' ||
                    tipo === 'assessor_parlamentar'
                );

                if (p.id && isTarget) {
                    const name = p.nome_completo.toLowerCase().trim();
                    idToName[p.id] = name;

                    if (p.foto_url) {
                        photoUrls[p.id] = p.foto_url;
                        photoUrls[name] = p.foto_url;
                    }
                }
            });

            const voterCounts: Record<string, number> = {};
            pessoas.forEach(p => {
                if (p.tipo === 'eleitor' && p.lideranca_id) {
                    const id = p.lideranca_id;
                    voterCounts[id] = (voterCounts[id] || 0) + 1;
                    const name = idToName[id];
                    if (name) {
                        voterCounts[name] = (voterCounts[name] || 0) + 1;
                    }
                }
            });

            const attendanceCounts: Record<string, number> = {};
            atendimentos.forEach(a => {
                const id = a.lideranca_id || a.responsavel_id;
                const name = (a.lideranca_nome || a.responsavel_nome || '').toLowerCase().trim();

                if (id) {
                    attendanceCounts[id] = (attendanceCounts[id] || 0) + 1;
                }
                if (name) {
                    attendanceCounts[name] = (attendanceCounts[name] || 0) + 1;
                }
            });

            const metas: Record<string, { cadastros: number; atendimentos: number }> = {};
            portalConfigs.forEach(conf => {
                if (conf.lideranca_id) {
                    metas[conf.lideranca_id] = {
                        cadastros: conf.meta_cadastros || 0,
                        atendimentos: conf.meta_atendimentos || 0
                    };
                }
            });

            const result = { voterCounts, attendanceCounts, photoUrls, metas };
            this._cache = result;
            this._cacheTime = Date.now();
            return result;
        } catch (e) {
            console.error('[Hub Gabinete - IA] Summary error:', e);
            return { voterCounts: {}, attendanceCounts: {}, photoUrls: {}, metas: {} };
        }
    }
};
