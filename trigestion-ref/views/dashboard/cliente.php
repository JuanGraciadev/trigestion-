<?php
session_start();

if (!isset($_SESSION['usuario']) || $_SESSION['usuario']['id_rol'] != '3') {
    header("Location: ../usuarios/login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../models/Venta.php';

$database   = new Database();
$db         = $database->conectar();
$ventaModel = new Venta($db);

$id_usuario = $_SESSION['usuario']['id_usuario'];
$misVentas  = $ventaModel->obtenerPorCliente($id_usuario);

// ── Estadísticas ──────────────────────────────────────────────────────────────
$totalPedidos  = count($misVentas);
$totalGastado  = array_sum(array_column($misVentas, 'total'));
$estadosCount  = ['Pendiente' => 0, 'En Proceso' => 0, 'Entregado' => 0, 'Cancelado' => 0];
foreach ($misVentas as $v) {
    $est = $v['estado'] ?? 'Pendiente';
    if (isset($estadosCount[$est])) $estadosCount[$est]++;
}
$pctEntregado = $totalPedidos > 0 ? round(($estadosCount['Entregado'] / $totalPedidos) * 100) : 0;
$pctPendiente = $totalPedidos > 0 ? round(($estadosCount['Pendiente'] / $totalPedidos) * 100) : 0;
$pctProceso   = $totalPedidos > 0 ? round(($estadosCount['En Proceso'] / $totalPedidos) * 100) : 0;
$pctCancelado = $totalPedidos > 0 ? round(($estadosCount['Cancelado'] / $totalPedidos) * 100) : 0;

// ── Último pedido ─────────────────────────────────────────────────────────────
$ultimoPedido = !empty($misVentas) ? $misVentas[0] : null;

$titulo = "Mi Dashboard";
require_once __DIR__ . '/../layouts/header.php';
require_once __DIR__ . '/../layouts/sidebar.php';
?>

<div class="space-y-10 pb-12">

    <!-- ── Hero de bienvenida ─────────────────────────────────────────────── -->
    <div class="relative rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-sky-500 via-indigo-600 to-indigo-700 p-10 md:p-14 text-white shadow-[0_20px_60px_rgba(14,165,233,0.35)] animate-fade-up">
        <div class="absolute inset-0 overflow-hidden pointer-events-none">
            <div class="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
            <div class="absolute bottom-0 left-10 w-64 h-64 bg-white/5 rounded-full blur-2xl"></div>
            <div class="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNikiLz48L3N2Zz4=')] opacity-40"></div>
        </div>
        <div class="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
            <div>
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 border border-white/20 text-white/90 text-xs font-bold uppercase tracking-widest mb-5 backdrop-blur-md">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-ping"></span>
                    Cuenta Activa
                </div>
                <h1 class="text-4xl md:text-5xl font-black tracking-tight leading-tight mb-3">
                    ¡Hola, <?= htmlspecialchars(explode(' ', $_SESSION['usuario']['nombres'])[0]) ?>! 👋
                </h1>
                <p class="text-white/75 text-lg font-medium max-w-lg">Bienvenido a tu panel personal de Trigestion. Aquí puedes ver el resumen de tus compras y gestionar tus pedidos.</p>
            </div>
            <div class="flex flex-col sm:flex-row gap-3 shrink-0 w-full md:w-auto">
                <a href="catalogo.php" class="flex items-center justify-center gap-2 bg-white text-sky-600 px-7 py-4 rounded-2xl font-extrabold shadow-[0_10px_30px_rgba(0,0,0,0.2)] hover:shadow-[0_15px_40px_rgba(0,0,0,0.25)] transition-all transform hover:-translate-y-1">
                    <i class="fas fa-store text-lg"></i> Ir al Catálogo
                </a>
                <a href="cliente_compras.php" class="flex items-center justify-center gap-2 bg-white/15 border border-white/25 text-white px-7 py-4 rounded-2xl font-extrabold backdrop-blur-md hover:bg-white/25 transition-all transform hover:-translate-y-1">
                    <i class="fas fa-bag-shopping text-lg"></i> Mis Pedidos
                </a>
            </div>
        </div>
    </div>

    <!-- ── KPI Cards ──────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 animate-fade-up delay-100">
        <!-- Total pedidos -->
        <div class="glass-card rounded-[2rem] p-6 border border-slate-100 relative overflow-hidden group hover:shadow-lg hover:-translate-y-1 transition-all">
            <div class="absolute top-0 right-0 w-28 h-28 bg-sky-400/10 rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-500"></div>
            <div class="w-12 h-12 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center text-xl mb-4"><i class="fas fa-receipt"></i></div>
            <div class="text-4xl font-black text-slate-800"><?= $totalPedidos ?></div>
            <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1.5">Pedidos Totales</div>
        </div>
        <!-- Total gastado -->
        <div class="glass-card rounded-[2rem] p-6 border border-slate-100 relative overflow-hidden group hover:shadow-lg hover:-translate-y-1 transition-all">
            <div class="absolute top-0 right-0 w-28 h-28 bg-indigo-400/10 rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-500"></div>
            <div class="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-xl mb-4"><i class="fas fa-dollar-sign"></i></div>
            <div class="text-3xl font-black text-slate-800">$<?= number_format($totalGastado, 0) ?></div>
            <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1.5">Total Gastado</div>
        </div>
        <!-- Entregados -->
        <div class="glass-card rounded-[2rem] p-6 border border-emerald-100 relative overflow-hidden group hover:shadow-lg hover:-translate-y-1 transition-all">
            <div class="absolute top-0 right-0 w-28 h-28 bg-emerald-400/10 rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-500"></div>
            <div class="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-xl mb-4"><i class="fas fa-circle-check"></i></div>
            <div class="text-4xl font-black text-emerald-700"><?= $estadosCount['Entregado'] ?></div>
            <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1.5">Entregados</div>
        </div>
        <!-- En curso -->
        <div class="glass-card rounded-[2rem] p-6 border border-amber-100 relative overflow-hidden group hover:shadow-lg hover:-translate-y-1 transition-all">
            <div class="absolute top-0 right-0 w-28 h-28 bg-amber-400/10 rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-500"></div>
            <div class="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-xl mb-4"><i class="fas fa-clock"></i></div>
            <div class="text-4xl font-black text-amber-700"><?= $estadosCount['Pendiente'] + $estadosCount['En Proceso'] ?></div>
            <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1.5">En Curso</div>
        </div>
    </div>

    <!-- ── Distribución + Último Pedido ──────────────────────────────────── -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-up delay-200">

        <!-- Barras de distribución -->
        <div class="glass-card rounded-[2.5rem] border border-slate-100 overflow-hidden">
            <div class="p-8 border-b border-slate-100 flex items-center justify-between">
                <div>
                    <h3 class="font-extrabold text-slate-800 text-lg flex items-center gap-2"><i class="fas fa-chart-bar text-sky-500"></i> Distribución de Pedidos</h3>
                    <p class="text-xs text-slate-400 font-semibold mt-0.5">Porcentaje por estado</p>
                </div>
                <a href="cliente_compras.php" class="text-xs font-bold text-sky-600 hover:text-indigo-600 flex items-center gap-1.5 px-3 py-2 bg-sky-50 hover:bg-indigo-50 rounded-xl border border-sky-100 transition-colors">
                    Ver todos <i class="fas fa-arrow-right text-[10px]"></i>
                </a>
            </div>
            <div class="p-8 space-y-5">
                <?php if ($totalPedidos > 0): ?>
                <div class="flex items-center gap-4">
                    <span class="text-xs font-bold text-slate-500 w-28 shrink-0 flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0"></span>Entregados</span>
                    <div class="flex-1 h-3.5 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500" style="width:<?= $pctEntregado ?>%"></div>
                    </div>
                    <span class="text-sm font-black text-emerald-600 w-10 text-right"><?= $pctEntregado ?>%</span>
                </div>
                <div class="flex items-center gap-4">
                    <span class="text-xs font-bold text-slate-500 w-28 shrink-0 flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0"></span>En Proceso</span>
                    <div class="flex-1 h-3.5 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-500" style="width:<?= $pctProceso ?>%"></div>
                    </div>
                    <span class="text-sm font-black text-blue-600 w-10 text-right"><?= $pctProceso ?>%</span>
                </div>
                <div class="flex items-center gap-4">
                    <span class="text-xs font-bold text-slate-500 w-28 shrink-0 flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"></span>Pendientes</span>
                    <div class="flex-1 h-3.5 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500" style="width:<?= $pctPendiente ?>%"></div>
                    </div>
                    <span class="text-sm font-black text-amber-600 w-10 text-right"><?= $pctPendiente ?>%</span>
                </div>
                <?php if ($estadosCount['Cancelado'] > 0): ?>
                <div class="flex items-center gap-4">
                    <span class="text-xs font-bold text-slate-500 w-28 shrink-0 flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-red-400 shrink-0"></span>Cancelados</span>
                    <div class="flex-1 h-3.5 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-red-400 to-red-500" style="width:<?= $pctCancelado ?>%"></div>
                    </div>
                    <span class="text-sm font-black text-red-500 w-10 text-right"><?= $pctCancelado ?>%</span>
                </div>
                <?php endif; ?>
                <?php else: ?>
                <div class="py-10 text-center text-slate-400">
                    <i class="fas fa-chart-pie text-4xl mb-3 opacity-30"></i>
                    <p class="font-bold text-sm">Sin datos aún</p>
                    <p class="text-xs mt-1">Realiza tu primer pedido para ver estadísticas.</p>
                </div>
                <?php endif; ?>
            </div>
        </div>

        <!-- Último pedido -->
        <div class="glass-card rounded-[2.5rem] border border-slate-100 overflow-hidden flex flex-col">
            <div class="p-8 border-b border-slate-100">
                <h3 class="font-extrabold text-slate-800 text-lg flex items-center gap-2"><i class="fas fa-clock-rotate-left text-indigo-500"></i> Último Pedido</h3>
                <p class="text-xs text-slate-400 font-semibold mt-0.5">Resumen de tu pedido más reciente</p>
            </div>
            <div class="p-8 flex-1 flex flex-col justify-center">
            <?php if ($ultimoPedido):
                $est = $ultimoPedido['estado'] ?? 'Pendiente';
                $estadoClasses = [
                    'Pendiente'  => 'bg-amber-100 text-amber-700 border-amber-200',
                    'En Proceso' => 'bg-blue-100 text-blue-700 border-blue-200',
                    'Entregado'  => 'bg-emerald-100 text-emerald-700 border-emerald-200',
                    'Cancelado'  => 'bg-red-100 text-red-700 border-red-200',
                ];
                $estadoIcons = ['Pendiente'=>'fa-clock','En Proceso'=>'fa-gears','Entregado'=>'fa-circle-check','Cancelado'=>'fa-circle-xmark'];
                $estCls = $estadoClasses[$est] ?? 'bg-slate-100 text-slate-600 border-slate-200';
                $estIco = $estadoIcons[$est] ?? 'fa-circle';
            ?>
            <div class="flex items-center gap-5 mb-6">
                <div class="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 font-black text-xl shrink-0">
                    #<?= $ultimoPedido['id_venta'] ?>
                </div>
                <div>
                    <h4 class="font-extrabold text-slate-800 text-xl">Pedido #<?= $ultimoPedido['id_venta'] ?></h4>
                    <p class="text-sm text-slate-400 font-semibold mt-0.5">
                        <i class="fas fa-calendar-alt mr-1"></i><?= date('d/m/Y H:i', strtotime($ultimoPedido['fecha'])) ?>
                    </p>
                </div>
                <span class="ml-auto px-4 py-2 rounded-full text-xs font-bold border <?= $estCls ?> flex items-center gap-1.5">
                    <i class="fas <?= $estIco ?>"></i> <?= $est ?>
                </span>
            </div>

            <?php if (!empty($ultimoPedido['productos_lista'])): ?>
            <div class="bg-slate-50 border border-slate-100 rounded-2xl p-4 mb-5">
                <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Productos</p>
                <p class="text-sm font-semibold text-slate-700"><?= htmlspecialchars($ultimoPedido['productos_lista']) ?></p>
            </div>
            <?php endif; ?>

            <div class="flex items-center justify-between">
                <div>
                    <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total</p>
                    <p class="text-3xl font-black text-sky-600 font-mono">$<?= number_format($ultimoPedido['total'], 2) ?></p>
                </div>
                <a href="cliente_compras.php" class="flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-xl transition-all transform hover:-translate-y-0.5 text-sm">
                    <i class="fas fa-list-ul"></i> Ver historial
                </a>
            </div>
            <?php else: ?>
            <div class="py-12 text-center text-slate-400">
                <div class="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                    <i class="fas fa-bag-shopping text-2xl opacity-30"></i>
                </div>
                <p class="font-bold text-slate-600 text-base">Aún no tienes pedidos</p>
                <p class="text-sm mt-1">¡Explora el catálogo y realiza tu primera compra!</p>
                <a href="catalogo.php" class="inline-flex items-center gap-2 mt-5 px-6 py-3 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all">
                    <i class="fas fa-store"></i> Ir al Catálogo
                </a>
            </div>
            <?php endif; ?>
            </div>
        </div>
    </div>

    <!-- ── Banner de envases retornables (si aplica) ──────────────────────── -->
    <?php
    try {
        require_once __DIR__ . '/../../models/DevolucionRetornables.php';
        $devModel = new DevolucionRetornables($db);
        $balancesClientes = $devModel->obtenerBalancesClientes();
        $misBalances = array_filter($balancesClientes, fn($b) => $b['id_usuario'] == $id_usuario && $b['en_consumo'] > 0);

        if (!empty($misBalances)):
    ?>
    <div class="glass-card rounded-[2rem] border border-amber-200/80 p-6 bg-gradient-to-r from-amber-50 to-orange-50/50 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-up">
        <div class="flex items-center gap-4 flex-col md:flex-row">
            <div class="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center text-xl shadow-md shadow-amber-200 animate-bounce shrink-0">
                <i class="fas fa-hourglass-half"></i>
            </div>
            <div>
                <h4 class="font-extrabold text-slate-800 text-base">Tienes envases en consumo pendientes de devolución</h4>
                <p class="text-xs text-slate-500 font-medium mt-0.5">Recuerda entregar los envases vacíos a nuestro repartidor al recibir tu próximo pedido de Trigestion.</p>
            </div>
        </div>
        <div class="flex flex-wrap gap-3 shrink-0">
            <?php foreach ($misBalances as $bal): ?>
            <div class="bg-white border border-amber-200 px-4 py-2.5 rounded-xl font-bold text-xs text-slate-700 flex items-center gap-2 shadow-sm">
                <span><?= htmlspecialchars($bal['producto_nombre']) ?>:</span>
                <span class="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-black text-sm"><?= $bal['en_consumo'] ?> uds</span>
            </div>
            <?php endforeach; ?>
        </div>
    </div>
    <?php endif; } catch(Exception $e) {} ?>

    <!-- ── Accesos directos ───────────────────────────────────────────────── -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 animate-fade-up delay-300">
        <a href="catalogo.php" class="glass-card rounded-[2rem] border border-slate-100 p-8 flex items-center gap-5 hover:border-sky-300 hover:shadow-[0_15px_40px_-15px_rgba(14,165,233,0.2)] hover:-translate-y-1 transition-all group">
            <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-sky-500/30 group-hover:scale-110 transition-transform">
                <i class="fas fa-store"></i>
            </div>
            <div>
                <h4 class="font-extrabold text-slate-800 text-lg">Catálogo de Productos</h4>
                <p class="text-sm text-slate-400 font-semibold mt-0.5">Explora y compra nuestros productos</p>
            </div>
            <i class="fas fa-arrow-right ml-auto text-slate-300 group-hover:text-sky-500 group-hover:translate-x-1 transition-all"></i>
        </a>
        <a href="cliente_compras.php" class="glass-card rounded-[2rem] border border-slate-100 p-8 flex items-center gap-5 hover:border-indigo-300 hover:shadow-[0_15px_40px_-15px_rgba(99,102,241,0.2)] hover:-translate-y-1 transition-all group">
            <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center text-2xl shadow-lg shadow-indigo-500/30 group-hover:scale-110 transition-transform">
                <i class="fas fa-bag-shopping"></i>
            </div>
            <div>
                <h4 class="font-extrabold text-slate-800 text-lg">Mis Compras</h4>
                <p class="text-sm text-slate-400 font-semibold mt-0.5">Revisa el estado de tus pedidos</p>
            </div>
            <i class="fas fa-arrow-right ml-auto text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all"></i>
        </a>
    </div>

</div>

<?php require_once __DIR__ . '/../layouts/footer.php'; ?>
