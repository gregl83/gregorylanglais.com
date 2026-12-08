function handler(event) {
    var request = event.request;
    if (request.uri !== '/' && request.uri !== '/index.html') return request;

    var focus = request.querystring.focus;
    if (!focus) return request;

    var slug;
    try {
        slug = decodeURIComponent(focus.value);
    } catch (error) {
        return request;
    }

    var slugs = ['github', 'agentvigilo', 'crunchbase', 'flickr', 'x', 'bixod'];
    if (slugs.indexOf(slug) !== -1) {
        request.uri = '/focus-previews/' + slug + '.html';
    }

    return request;
}
