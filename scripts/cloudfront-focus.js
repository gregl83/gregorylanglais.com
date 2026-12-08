function handler(event) {
    const request = event.request;
    if (request.uri !== '/' && request.uri !== '/index.html') return request;

    const focus = request.querystring.focus;
    if (!focus) return request;

    let slug;
    try {
        slug = decodeURIComponent(focus.value);
    } catch {
        return request;
    }

    const slugs = ['github', 'agentvigilo', 'crunchbase', 'flickr', 'x', 'bixod'];
    if (slugs.includes(slug)) {
        request.uri = `/focus-previews/${slug}.html`;
    }

    return request;
}
