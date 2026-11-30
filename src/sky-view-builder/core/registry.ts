import type { ViewBuilderPlugin } from "./plugin";

/**
 * The PluginRegistry handles the registration and retrieval of view-builder plugins.
 * It acts as a single source of truth for all available components in the builder.
 */
export class PluginRegistry {
    private static instance: PluginRegistry;
    private plugins: Map<string, ViewBuilderPlugin<any, any>> = new Map();

    private constructor() {}

    /**
     * Standard Singleton access
     */
    public static getInstance(): PluginRegistry {
        if (!PluginRegistry.instance) {
            PluginRegistry.instance = new PluginRegistry();
        }
        return PluginRegistry.instance;
    }

    /**
     * Registers a new plugin to the builder.
     * @param plugin The plugin definition to add.
     */
    public register(plugin: ViewBuilderPlugin<any, any>): void {
        if (this.plugins.has(plugin.id)) {
            console.warn(`[PluginRegistry] Plugin with ID "${plugin.id}" is already registered. Overwriting existing plugin.`);
        }
        this.plugins.set(plugin.id, plugin);
    }

    /**
     * Registers multiple plugins at once.
     */
    public registerAll(plugins: ViewBuilderPlugin<any, any>[]): void {
        plugins.forEach(p => this.register(p));
    }

    /**
     * Retrieves a plugin by its unique ID.
     */
    public getPlugin<T = any, S = any>(id: string): ViewBuilderPlugin<T, S> | undefined {
        return this.plugins.get(id) as ViewBuilderPlugin<T, S> | undefined;
    }

    /**
     * Returns all registered plugins. Useful for building the toolbar/palette.
     */
    public getAllPlugins(): ViewBuilderPlugin<any, any>[] {
        return Array.from(this.plugins.values());
    }

    /**
     * Filters plugins by their pluginType (e.g. 'chart', 'layout').
     */
    public getPluginsByType(type: string): ViewBuilderPlugin<any, any>[] {
        return this.getAllPlugins().filter(p => p.pluginType === type);
    }

    /**
     * Clears all registered plugins (mostly useful for testing).
     */
    public clear(): void {
        this.plugins.clear();
    }

    /** Not supported in the client (plugins arrive as a plugin pack). */
    public async loadRemotePlugin(): Promise<void> {}
}

/**
 * Exported singleton instance for global use.
 * Usage: 
 * import { registry } from "@/core/registry";
 * registry.register(myPlugin);
 */
export const registry = PluginRegistry.getInstance();