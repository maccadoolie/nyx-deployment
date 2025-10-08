// Quick localStorage clear function for when you have storage issues
function clearNyxStorage() {
  localStorage.removeItem('nyx-memories');
  localStorage.removeItem('nyx-vision-store');
  console.log('🗑️ Cleared Nyx localStorage data');
  console.log('Refresh the page to reset the app');
}

// Run this in browser console if you get storage errors:
// clearNyxStorage()