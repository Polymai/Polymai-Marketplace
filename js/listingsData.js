(function () {
  function requireClient() {
    if (!window.__sb__) throw new Error("Supabase client not initialized");
    if (!window.__DATA__ || !window.__DATA__.app || !window.__DATA__.app.app_id) throw new Error("Missing app config");
    return window.__sb__;
  }

  function appId() {
    return window.__DATA__.app.app_id;
  }

  function listingType() {
    return "listing";
  }

  function toCardModel(row) {
    var p = row && row.payload ? row.payload : {};
    return {
      id: row.id,
      entity_id: p.entity_id || row.id,
      title: String(p.title || ""),
      description: String(p.description || ""),
      price: Number(p.price || 0),
      category: String(p.category || "other"),
      location: String(p.location || ""),
      imageUrl: String(p.imageUrl || ""),
      created_at: row.created_at,
      created_by: row.created_by,
      seller_name: String(p.seller_name || ""),
      updated_at: String(p.updated_at || row.created_at || "")
    };
  }

  function fmtISO(d) {
    try {
      return new Date(d).toISOString();
    } catch (_e) {
      return new Date().toISOString();
    }
  }

  async function listLatest(limit) {
    var sb = requireClient();
    var res = await sb
      .from("app_data")
      .select("id, app_id, type, payload, created_at, created_by")
      .eq("app_id", appId())
      .eq("type", listingType())
      .order("created_at", { ascending: false })
      .limit(limit);

    if (res.error) throw res.error;
    return (res.data || []).map(toCardModel);
  }

  async function getById(id) {
    var sb = requireClient();
    var res = await sb
      .from("app_data")
      .select("id, app_id, type, payload, created_at, created_by")
      .eq("id", id)
      .eq("app_id", appId())
      .eq("type", listingType())
      .maybeSingle();

    if (res.error) throw res.error;
    if (!res.data) return null;
    return toCardModel(res.data);
  }

  async function search(q, category, limit) {
    var sb = requireClient();
    var query = sb
      .from("app_data")
      .select("id, app_id, type, payload, created_at, created_by")
      .eq("app_id", appId())
      .eq("type", listingType());

    if (category && category !== "all") query = query.contains("payload", { category: category });

    if (q) {
      var qq = String(q).trim().toLowerCase();
      if (qq) query = query.ilike("payload->>title", "%" + qq + "%");
    }

    var res = await query.order("created_at", { ascending: false }).limit(limit);
    if (res.error) throw res.error;
    return (res.data || []).map(toCardModel);
  }

  async function createListing(input) {
    var sb = requireClient();
    var userRes = await sb.auth.getUser();
    if (userRes.error) throw userRes.error;
    if (!userRes.data || !userRes.data.user) throw new Error("Not signed in");

    var now = new Date().toISOString();
    var entityId = "lst_" + now.replace(/[-:.TZ]/g, "") + "_" + String(Math.random()).slice(2, 8);

    var payload = {
      entity_id: entityId,
      title: String(input.title || "").trim(),
      description: String(input.description || "").trim(),
      price: Number(input.price || 0),
      category: String(input.category || "other"),
      location: String(input.location || "").trim(),
      imageUrl: String(input.imageUrl || "").trim(),
      seller_name: String(input.seller_name || "").trim(),
      updated_at: now
    };

    var ins = await sb
      .from("app_data")
      .insert([{ app_id: appId(), type: listingType(), payload: payload, created_by: userRes.data.user.id }])
      .select("id, app_id, type, payload, created_at, created_by")
      .single();

    if (ins.error) throw ins.error;
    return toCardModel(ins.data);
  }

  async function updateListing(id, input) {
    var sb = requireClient();
    var userRes = await sb.auth.getUser();
    if (userRes.error) throw userRes.error;
    if (!userRes.data || !userRes.data.user) throw new Error("Not signed in");

    var existing = await getById(id);
    if (!existing) throw new Error("Listing not found");
    if (existing.created_by !== userRes.data.user.id) throw new Error("You can only edit your own listings");

    var now = new Date().toISOString();

    var payload = {
      entity_id: existing.entity_id,
      title: String(input.title || "").trim(),
      description: String(input.description || "").trim(),
      price: Number(input.price || 0),
      category: String(input.category || "other"),
      location: String(input.location || "").trim(),
      imageUrl: String(input.imageUrl || "").trim(),
      seller_name: String(input.seller_name || "").trim(),
      updated_at: now
    };

    var upd = await sb
      .from("app_data")
      .update({ payload: payload })
      .eq("id", id)
      .eq("app_id", appId())
      .eq("type", listingType())
      .select("id, app_id, type, payload, created_at, created_by")
      .single();

    if (upd.error) throw upd.error;
    return toCardModel(upd.data);
  }

  async function deleteListing(id) {
    var sb = requireClient();
    var userRes = await sb.auth.getUser();
    if (userRes.error) throw userRes.error;
    if (!userRes.data || !userRes.data.user) throw new Error("Not signed in");

    var existing = await getById(id);
    if (!existing) throw new Error("Listing not found");
    if (existing.created_by !== userRes.data.user.id) throw new Error("You can only delete your own listings");

    var del = await sb
      .from("app_data")
      .delete()
      .eq("id", id)
      .eq("app_id", appId())
      .eq("type", listingType());

    if (del.error) throw del.error;
    return true;
  }

  window.__listingsData__ = {
    listLatest: listLatest,
    search: search,
    getById: getById,
    createListing: createListing,
    updateListing: updateListing,
    deleteListing: deleteListing,
    _fmtISO: fmtISO
  };
})();