export default function Loading() {
  return <main className="page-shell" aria-busy="true">
    <div className="map-skeleton" />
    <div className="places-grid" aria-hidden="true">
      {[0, 1, 2].map((item) => <div className="place-card" key={item}><div className="map-skeleton" /><div className="place-card-content"><div className="map-skeleton" /></div></div>)}
    </div>
  </main>
}
