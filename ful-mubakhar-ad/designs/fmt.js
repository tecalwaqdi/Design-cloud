// ?format=feed|story -> class on #poster
document.getElementById('poster').classList.add(new URLSearchParams(location.search).get('format') || 'feed');
