/**
 * DURO backend configuration.
 *
 * Fill these two values from your Supabase project:
 *   Supabase Dashboard -> Project Settings -> API
 *   - Project URL  -> supabaseUrl
 *   - anon public key -> supabaseAnonKey   (safe to publish; row-level
 *     security in supabase-setup.sql controls what it can access.
 *     NEVER put the service_role key here.)
 *
 * While these are empty the site runs in local-only mode
 * (accounts/orders stay in the visitor's browser).
 */
window.DURO_CONFIG = {
    supabaseUrl: "https://otgnmdfyqpmybxnysklo.supabase.co",
    supabaseAnonKey: "sb_publishable_XygkZvWT-5vQM1IIkikBWA_NWzzNzo2"
};
