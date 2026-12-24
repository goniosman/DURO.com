/**
 * DURO backend layer (Supabase Auth + Postgres).
 *
 * Enabled only when assets/js/config.js has a Supabase URL + anon key.
 * When disabled, app.js falls back to the local-only behaviour.
 * Database schema + security policies: supabase-setup.sql
 */
(function () {
    const cfg = window.DURO_CONFIG || {};
    const enabled = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
    let client = null;
    if (enabled) {
        client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    }

    function mapOrder(row) {
        return {
            id: row.id,
            orderId: row.order_code,
            date: new Date(row.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) +
                  ', ' + new Date(row.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
            customerName: row.customer_name,
            customerPhone: row.customer_phone,
            customerEmail: row.customer_email || '',
            deliveryFee: row.delivery_fee,
            deliveryZone: row.delivery_zone,
            address: row.address,
            items: row.items || [],
            totalAmount: row.total_amount,
            advancePaid: row.advance_paid,
            dueOnDelivery: row.due_on_delivery,
            paymentMethod: row.payment_method,
            senderNumber: row.sender_number,
            trxId: row.trx_id,
            status: row.status
        };
    }

    async function getProfile(userId) {
        const { data, error } = await client.from('profiles').select('*').eq('id', userId).single();
        if (error) return null;
        return data;
    }

    window.DURO_BACKEND = {
        enabled,

        async signUp({ name, phone, email, password }) {
            const { data, error } = await client.auth.signUp({
                email, password,
                options: { data: { name, phone } }
            });
            if (error) throw error;
            // data.session is null when email confirmation is required
            return { user: data.user, needsEmailConfirm: !data.session };
        },

        async signIn({ email, password }) {
            const { data, error } = await client.auth.signInWithPassword({ email, password });
            if (error) throw error;
            const profile = await getProfile(data.user.id);
            return {
                name: (profile && profile.name) || data.user.user_metadata?.name || email.split('@')[0],
                phone: (profile && profile.phone) || data.user.user_metadata?.phone || '',
                email: data.user.email,
                isAdmin: Boolean(profile && profile.is_admin)
            };
        },

        async signOut() {
            await client.auth.signOut();
        },

        async resetPassword(email) {
            const { error } = await client.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + window.location.pathname
            });
            if (error) throw error;
        },

        async signInWithGoogle() {
            const { error } = await client.auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo: window.location.origin + window.location.pathname }
            });
            if (error) throw error;
        },

        // Returns the signed-in user (with profile) or null. Used on page
        // load and after OAuth / email-confirm redirects.
        async currentUser() {
            const { data } = await client.auth.getSession();
            const user = data.session && data.session.user;
            if (!user) return null;
            const profile = await getProfile(user.id);
            return {
                name: (profile && profile.name) || user.user_metadata?.name || user.email.split('@')[0],
                phone: (profile && profile.phone) || user.user_metadata?.phone || '',
                email: user.email,
                isAdmin: Boolean(profile && profile.is_admin)
            };
        },

        async submitOrder(order) {
            const { data: sessionData } = await client.auth.getSession();
            const userId = sessionData.session ? sessionData.session.user.id : null;
            const { error } = await client.from('orders').insert({
                order_code: order.orderId,
                user_id: userId,
                customer_name: order.customerName,
                customer_phone: order.customerPhone,
                customer_email: order.customerEmail || null,
                address: order.address,
                delivery_zone: order.deliveryZone,
                delivery_fee: order.deliveryFee,
                items: order.items,
                total_amount: order.totalAmount,
                advance_paid: order.advancePaid,
                due_on_delivery: order.dueOnDelivery,
                payment_method: order.paymentMethod,
                sender_number: order.senderNumber,
                trx_id: order.trxId,
                status: order.status
            });
            if (error) throw error;
        },

        async fetchMyOrders() {
            const { data, error } = await client.from('orders')
                .select('*').order('created_at', { ascending: false });
            if (error) throw error;
            return data.map(mapOrder);
        },

        async fetchAllOrders() {
            return this.fetchMyOrders(); // RLS returns all rows for admins, own rows for customers
        },

        async updateOrderStatus(id, status) {
            const { error } = await client.from('orders').update({ status }).eq('id', id);
            if (error) throw error;
        },

        async deleteOrder(id) {
            const { error } = await client.from('orders').delete().eq('id', id);
            if (error) throw error;
        },

        // Published store content (products / banners / flash sale).
        // Everyone can read; only admins can write (RLS).
        async fetchStoreContent() {
            const { data, error } = await client.from('store_content').select('key, data');
            if (error) throw error;
            const out = {};
            (data || []).forEach(row => { out[row.key] = row.data; });
            return out;
        },

        async saveStoreContent(key, data) {
            const { error } = await client.from('store_content')
                .upsert({ key, data, updated_at: new Date().toISOString() }, { onConflict: 'key' });
            if (error) throw error;
        }
    };
})();
