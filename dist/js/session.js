async function apiFetch(url, options) {
    const response = await fetch(url, options);
    if (response.status === 401) {
        window.location.replace('/login');
        throw new Error('Sesi telah berakhir.');
    }
    return response;
}
