type FasderInstance = {
  id: string; name: string; path: string; source: string;
  versions: string[]; mods: string[]; modCount: number;
  resourcepacks: string[]; shaderpacks: string[]; configCount: number;
  invalid?: boolean;
};
declare global {
  interface Window {
    fasder?: {
      scanInstances: () => Promise<FasderInstance[]>;
      chooseInstance: () => Promise<FasderInstance | null>;
    };
  }
}
export {};
