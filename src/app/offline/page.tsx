export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 text-center">
      <div className="space-y-2">
        <h1 className="text-xl font-bold">Sin conexión</h1>
        <p className="text-sm text-neutral-400">
          No se pudo conectar con Carrocerias Yecla. Comprueba tu conexión a internet e inténtalo de nuevo.
        </p>
      </div>
    </div>
  );
}
