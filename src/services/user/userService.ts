import { db } from '../firebase/config';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, orderBy, limit, where } from 'firebase/firestore';
import type { UserProfile } from '../../types/user';
import type { Politico, PoliticoFilters } from '../../types/tse';

const USERS_COLLECTION = 'users';
const POLITICOS_COLLECTION = 'politicos';
const TSE_POLITICOS_COLLECTION = 'tse-politicos';
const TSE_ANOS_COLLECTION = 'tse-anos-eleicoes';
const TSE_PARTIDOS_COLLECTION = 'tse-partidos';
const TSE_MUNICIPIOS_COLLECTION = 'tse-municipios';
const TSE_ESTADOS_COLLECTION = 'tse-estados';

export const isFederalElection = (ano: number | string): boolean => {
    const year = Number(ano);
    // Anos de eleições federais/estaduais: 2014, 2018, 2022, 2026...
    // São anos pares não divisíveis por 4 que restam 2 quando divididos por 4? 
    // Não, 2014/4 tem resto 2. 2016/4 tem resto 0 (municipal). 2018/4 tem resto 2. 2020/4 tem resto 0.
    // Então anos de eleição federal são anos onde (ano % 4 === 2) considerando o ciclo atual.
    // Mas para ser seguro e seguir o pedido do usuário, vamos usar a lista ou a lógica de resto.
    const federalYears = [2014, 2018, 2022, 2026];
    return federalYears.includes(year) || (year > 2026 && year % 4 === 2);
};

export const userService = {
    async getUserProfile(uid: string): Promise<UserProfile | null> {
        const docRef = doc(db, USERS_COLLECTION, uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return docSnap.data() as UserProfile;
        }
        return null;
    },

    async listAllUsers(): Promise<UserProfile[]> {
        try {
            const q = query(collection(db, USERS_COLLECTION), orderBy('createdAt', 'desc'));
            const snapshot = await getDocs(q);
            const users: UserProfile[] = [];
            snapshot.forEach(doc => {
                users.push(doc.data() as UserProfile);
            });
            return users;
        } catch (error) {
            console.error("Error listing all users:", error);
            return [];
        }
    },

    async createUserProfile(profile: UserProfile): Promise<void> {
        const docRef = doc(db, USERS_COLLECTION, profile.uid);
        await setDoc(docRef, {
            ...profile,
            createdAt: profile.createdAt || Date.now(),
            updatedAt: Date.now()
        });
    },

    async adminCreateUser(userData: {
        email: string;
        passwordAlt: string;
        displayName: string;
        role: UserProfile['role'];
        linkedPoliticoId?: string;
        linkedPoliticoData?: UserProfile['linkedPoliticoData'];
    }): Promise<string> {
        // Importação dinâmica para evitar ciclos e problemas de inicialização
        const { initializeApp, deleteApp } = await import('firebase/app');
        const { getAuth, createUserWithEmailAndPassword } = await import('firebase/auth');
        const { firebaseConfig } = await import('../firebase/config');

        // Cria uma instância secundária para não deslogar o admin atual
        const secondaryApp = initializeApp(firebaseConfig, 'SecondaryAuth');
        const secondaryAuth = getAuth(secondaryApp);

        try {
            const userCredential = await createUserWithEmailAndPassword(
                secondaryAuth,
                userData.email,
                userData.passwordAlt
            );

            const uid = userCredential.user.uid;

            // Cria o perfil no Firestore usando a conexão principal (db)
            const newProfile: UserProfile = {
                uid,
                email: userData.email,
                displayName: userData.displayName,
                role: userData.role,
                linkedPoliticoId: userData.linkedPoliticoId,
                linkedPoliticoData: userData.linkedPoliticoData,
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            await this.createUserProfile(newProfile);

            return uid;
        } finally {
            // Limpa a instância secundária
            await deleteApp(secondaryApp);
        }
    },

    async updateUserProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
        const docRef = doc(db, USERS_COLLECTION, uid);
        await updateDoc(docRef, {
            ...data,
            updatedAt: Date.now()
        });
    },

    async toggleFavoritePolitico(uid: string, politicoId: string): Promise<string[]> {
        const docRef = doc(db, USERS_COLLECTION, uid);
        const docSnap = await getDoc(docRef);

        let newFavorites: string[] = [];
        if (docSnap.exists()) {
            const data = docSnap.data() as UserProfile;
            const currentFavorites = data.favoritePoliticos || [];
            if (currentFavorites.includes(politicoId)) {
                newFavorites = currentFavorites.filter(id => id !== politicoId);
            } else {
                newFavorites = [...currentFavorites, politicoId];
            }
        } else {
            newFavorites = [politicoId];
        }

        await updateDoc(docRef, {
            favoritePoliticos: newFavorites,
            updatedAt: Date.now()
        });

        return newFavorites;
    },

    async getPoliticosByIds(ids: string[]): Promise<Politico[]> {
        if (!ids || ids.length === 0) return [];

        // Firestore 'in' query supports up to 10 elements. For more, we need chunks.
        const chunks = [];
        for (let i = 0; i < ids.length; i += 10) {
            chunks.push(ids.slice(i, i + 10));
        }

        const results: Politico[] = [];
        for (const chunk of chunks) {
            const q = query(collection(db, TSE_POLITICOS_COLLECTION), where('sq_candidato', 'in', chunk));
            const snap = await getDocs(q);
            snap.forEach(doc => results.push(doc.data() as Politico));
        }

        return results;
    },

    async listElectedPoliticos(filters: PoliticoFilters): Promise<Politico[]> {
        if (!filters.ano) {
            throw new Error("O ano da eleição é obrigatório.");
        }

        let politicos: Politico[] = [];

        try {
            const politicosRef = collection(db, TSE_POLITICOS_COLLECTION);

            // Build query based on filters
            // Note: We removed orderBy from Firestore query to do custom sorting in memory
            let constraints: any[] = [
                where('ano_eleicao', '==', Number(filters.ano))
            ];

            if (filters.estado) {
                constraints.unshift(where('uf', '==', filters.estado));
            }

            if (filters.municipio) {
                constraints.unshift(where('nm_ue', '==', filters.municipio));
            }
            if (filters.partido) {
                constraints.unshift(where('nm_partido', '==', filters.partido));
            }

            const q = query(politicosRef, ...constraints);
            const querySnapshot = await getDocs(q);
            console.log(`[listElectedPoliticos] Retornados ${querySnapshot.size} documentos do Firestore.`);

            querySnapshot.forEach((doc) => {
                const data = doc.data() as Politico;
                politicos.push(data);
            });

            // Apply search filter if provided
            if (filters.searchTerm) {
                const normalizedSearch = filters.searchTerm.toLowerCase();
                politicos = politicos.filter(p =>
                    p.nm_candidato.toLowerCase().includes(normalizedSearch) ||
                    p.nm_urna_candidato.toLowerCase().includes(normalizedSearch) ||
                    p.nr_candidato.includes(filters.searchTerm!)
                );
            }

            // Helper function to check if a politician was elected
            const isEleito = (politico: Politico): boolean => {
                const statusEleito = [
                    'ELEITO',
                    'ELEITO POR QP',
                    'ELEITO POR MÉDIA'
                ];

                // Check both cd_sit_tot_turno and ds_sit_tot_turno
                const dsStatus = (politico.ds_sit_tot_turno || '').toUpperCase();
                const cdStatus = (politico.cd_sit_tot_turno || '').toUpperCase();

                return statusEleito.includes(dsStatus) || statusEleito.includes(cdStatus);
            };

            // Sort: elected first, then by name
            politicos.sort((a, b) => {
                const aEleito = isEleito(a);
                const bEleito = isEleito(b);

                // If one is elected and the other isn't, elected comes first
                if (aEleito && !bEleito) return -1;
                if (!aEleito && bEleito) return 1;

                // If both have the same election status, sort by name
                return a.nm_candidato.localeCompare(b.nm_candidato);
            });

            return politicos;
        } catch (error) {
            console.error("Error fetching elected politicos:", error);
            throw error;
        }
    },

    async listAnosEleicoes(): Promise<number[]> {
        const anos: number[] = [];
        try {
            const q = query(collection(db, TSE_ANOS_COLLECTION), orderBy('ano', 'desc'));
            const snapshot = await getDocs(q);
            snapshot.forEach(doc => anos.push(doc.data().ano));
        } catch (error) {
            console.error("Error listing years:", error);
        }
        return anos.length > 0 ? anos : [2024, 2022, 2020];
    },

    async listEstados(): Promise<{ sg_uf: string, nm_estado: string }[]> {
        try {
            const q = query(collection(db, TSE_ESTADOS_COLLECTION), orderBy('nm_estado'));
            const snapshot = await getDocs(q);
            const estados: { sg_uf: string, nm_estado: string }[] = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.sg_uf && data.nm_estado) {
                    estados.push({
                        sg_uf: data.sg_uf,
                        nm_estado: data.nm_estado
                    });
                }
            });
            if (estados.length > 0) return estados;
        } catch (error) {
            console.error("Error listing states from Firestore:", error);
        }

        // Hardcoded list of Brazilian states as fallback
        return [
            { sg_uf: 'AC', nm_estado: 'ACRE' },
            { sg_uf: 'AL', nm_estado: 'ALAGOAS' },
            { sg_uf: 'AP', nm_estado: 'AMAPÁ' },
            { sg_uf: 'AM', nm_estado: 'AMAZONAS' },
            { sg_uf: 'BA', nm_estado: 'BAHIA' },
            { sg_uf: 'CE', nm_estado: 'CEARÁ' },
            { sg_uf: 'DF', nm_estado: 'DISTRITO FEDERAL' },
            { sg_uf: 'ES', nm_estado: 'ESPÍRITO SANTO' },
            { sg_uf: 'GO', nm_estado: 'GOIÁS' },
            { sg_uf: 'MA', nm_estado: 'MARANHÃO' },
            { sg_uf: 'MT', nm_estado: 'MATO GROSSO' },
            { sg_uf: 'MS', nm_estado: 'MATO GROSSO DO SUL' },
            { sg_uf: 'MG', nm_estado: 'MINAS GERAIS' },
            { sg_uf: 'PA', nm_estado: 'PARÁ' },
            { sg_uf: 'PB', nm_estado: 'PARAÍBA' },
            { sg_uf: 'PR', nm_estado: 'PARANÁ' },
            { sg_uf: 'PE', nm_estado: 'PERNAMBUCO' },
            { sg_uf: 'PI', nm_estado: 'PIAUÍ' },
            { sg_uf: 'RJ', nm_estado: 'RIO DE JANEIRO' },
            { sg_uf: 'RN', nm_estado: 'RIO GRANDE DO NORTE' },
            { sg_uf: 'RS', nm_estado: 'RIO GRANDE DO SUL' },
            { sg_uf: 'RO', nm_estado: 'RONDÔNIA' },
            { sg_uf: 'RR', nm_estado: 'RORAIMA' },
            { sg_uf: 'SC', nm_estado: 'SANTA CATARINA' },
            { sg_uf: 'SP', nm_estado: 'SÃO PAULO' },
            { sg_uf: 'SE', nm_estado: 'SERGIPE' },
            { sg_uf: 'TO', nm_estado: 'TOCANTINS' }
        ];
    },

    async listMunicipios(uf: string, ano: number): Promise<string[]> {
        let municipios: string[] = [];
        console.log(`[listMunicipios] Tentando carregar municípios para UF: ${uf}, Ano: ${ano}`);

        try {
            // 1ª Tentativa: Com filtro de ano
            const q = query(
                collection(db, TSE_MUNICIPIOS_COLLECTION),
                where('uf', '==', uf),
                where('ano', '==', Number(ano))
            );

            let snapshot = await getDocs(q);

            // 2ª Tentativa: Se não houver resultados com 'ano', tentamos 'ano_eleicao'
            if (snapshot.empty) {
                console.log(`[listMunicipios] Nenhum resultado com 'ano', tentando 'ano_eleicao'...`);
                const q2 = query(
                    collection(db, TSE_MUNICIPIOS_COLLECTION),
                    where('uf', '==', uf),
                    where('ano_eleicao', '==', Number(ano))
                );
                snapshot = await getDocs(q2);
            }

            // 3ª Tentativa: Fallback total (sem filtro de ano)
            if (snapshot.empty) {
                console.warn(`[listMunicipios] Municípios não encontrados para o ano ${ano}. Carregando todos da UF: ${uf}`);
                const q3 = query(
                    collection(db, TSE_MUNICIPIOS_COLLECTION),
                    where('uf', '==', uf)
                );
                snapshot = await getDocs(q3);
            }

            console.log(`[listMunicipios] Snapshot final retornado com ${snapshot.size} documentos`);

            snapshot.forEach(doc => {
                const data = doc.data() as any;
                const municipioNome = data.nm_ue || data.nm_municipio;
                if (municipioNome && !municipios.includes(municipioNome)) {
                    municipios.push(municipioNome);
                }
            });

            // Ordenação em memória
            municipios.sort((a, b) => a.localeCompare(b, 'pt-BR'));

        } catch (error: any) {
            console.error("[listMunicipios] Erro ao listar municípios:", error);

            if (error.message && error.message.includes('index')) {
                console.error("[listMunicipios] ⚠️ ÍNDICE NECESSÁRIO - Link:", error.message);
            }
        }

        return municipios;
    },

    async listPartidos(ano?: number): Promise<string[]> {
        const partidos: string[] = [];
        try {
            let q: any;
            if (ano) {
                // Filter parties by election year - Removed orderBy to avoid composite index requirement
                q = query(
                    collection(db, TSE_PARTIDOS_COLLECTION),
                    where('ano_eleicao', '==', ano)
                );
            } else {
                // Get all parties
                q = query(collection(db, TSE_PARTIDOS_COLLECTION));
            }

            console.log(`[listPartidos] Buscando partidos para o ano: ${ano || 'Todos'}`);
            const snapshot = await getDocs(q);
            console.log(`[listPartidos] Snapshot retornado com ${snapshot.size} documentos`);

            const partidosSet = new Set<string>();

            snapshot.forEach(doc => {
                const data = doc.data() as any;
                const partidoNome = data.nm_partido;
                if (partidoNome) {
                    partidosSet.add(partidoNome);
                }
            });

            const sortedPartidosList = Array.from(partidosSet).sort((a, b) => a.localeCompare(b, 'pt-BR'));
            console.log(`[listPartidos] Total de partidos únicos encontrados: ${sortedPartidosList.length}`);
            partidos.push(...sortedPartidosList);
        } catch (error: any) {
            console.error("[listPartidos] Erro ao listar partidos:", error);
            if (error.message && error.message.includes('index')) {
                console.error("[listPartidos] ⚠️ ÍNDICE NECESSÁRIO - Link:", error.message);
            }
        }
        return partidos;
    },

    async listPoliticos(searchTerm?: string): Promise<Politico[]> {
        let politicos: Politico[] = [];

        try {
            const politicosRef = collection(db, POLITICOS_COLLECTION);
            const q = query(politicosRef, orderBy('nm_urna_candidato'), limit(100));
            const querySnapshot = await getDocs(q);
            querySnapshot.forEach((doc) => {
                politicos.push(doc.data() as Politico);
            });
        } catch (error) {
            console.error("Error fetching from Firestore:", error);
        }

        if (searchTerm) {
            const normalizedSearch = searchTerm.toLowerCase();
            return politicos.filter(p =>
                p.nm_candidato.toLowerCase().includes(normalizedSearch) ||
                p.nm_urna_candidato.toLowerCase().includes(normalizedSearch)
            );
        }

        return politicos;
    },

    async getPoliticoById(id: string): Promise<Politico | null> {
        try {
            // Primeiro tenta pelo ID do documento na coleção principal
            const docRef = doc(db, TSE_POLITICOS_COLLECTION, id);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                return docSnap.data() as Politico;
            }

            // Se não encontrar, tenta buscar pelo campo sq_candidato (que pode ser string ou número)
            const qStr = query(collection(db, TSE_POLITICOS_COLLECTION), where('sq_candidato', '==', String(id)), limit(1));
            const snapStr = await getDocs(qStr);
            if (!snapStr.empty) return snapStr.docs[0].data() as Politico;

            const qNum = query(collection(db, TSE_POLITICOS_COLLECTION), where('sq_candidato', '==', Number(id)), limit(1));
            const snapNum = await getDocs(qNum);
            if (!snapNum.empty) return snapNum.docs[0].data() as Politico;

        } catch (error) {
            console.error("Error fetching politico by ID:", error);
        }
        return null;
    }
};
