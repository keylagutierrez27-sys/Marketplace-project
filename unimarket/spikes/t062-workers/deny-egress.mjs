// Bound as globalOutbound. No internet/network service is defined by this spike.
export default {
  fetch() {
    return new Response('Outbound disabled for local viability', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  },
};
