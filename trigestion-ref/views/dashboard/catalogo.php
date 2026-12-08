<?php
session_start();

if (!isset($_SESSION['usuario']) || $_SESSION['usuario']['id_rol'] != '3') {
    header("Location: ../usuarios/login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../models/Producto.php';
require_once __DIR__ . '/../../models/Categoria.php';
require_once __DIR__ . '/../../models/Venta.php';

$database      = new Database();
$db            = $database->conectar();
$productoModel = new Producto($db);
$categoriaModel= new Categoria($db);
$ventaModel    = new Venta($db);

$filtro_cat = $_GET['cat'] ?? null;

$todos_productos = $productoModel->obtenerTodos();
$categorias      = $categoriaModel->obtenerTodas();

$productos = [];
foreach ($todos_productos as $p) {
    if (($p['estado'] ?? 1) == 1) {
        $p['stock'] = $ventaModel->stockDisponible($p['id_producto']);
        if ($filtro_cat) {
            if ($p['id_categoria'] == $filtro_cat) $productos[] = $p;
        } else {
            $productos[] = $p;
        }
    }
}

// Carrito en sesión
$carrito     = $_SESSION['carrito'] ?? [];
$carrito_cnt = array_sum(array_column($carrito, 'cantidad'));
$carrito_total = 0;
foreach ($carrito as $item) $carrito_total += $item['precio_unitario'] * $item['cantidad'];

$titulo = "Catálogo Trigestion";
require_once __DIR__ . '/../layouts/header.php';
require_once __DIR__ . '/../layouts/sidebar.php';
?>

<style>
/* Cart Sidebar Overlay */
.cart-overlay {
    position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
    background: rgba(15, 23, 42, 0.4); backdrop-filter: blur(4px);
    z-index: 40; opacity: 0; visibility: hidden; transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
.cart-overlay.open { opacity: 1; visibility: visible; }

/* Cart Sidebar */
.cart-sidebar {
    position: fixed; top: 0; right: -100%; width: 90%; max-width: 450px; height: 100vh;
    background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    z-index: 50; box-shadow: -10px 0 40px rgba(0, 0, 0, 0.1);
    transition: right 0.5s cubic-bezier(0.4, 0, 0.2, 1);
    display: flex; flex-direction: column;
}
.cart-sidebar.open { right: 0; }

/* Stock Badges */
.stock-badge-0 { background-color: #fef2f2; color: #ef4444; border: 1px solid #fecaca; }
.stock-badge-low { background-color: #fffbeb; color: #f59e0b; border: 1px solid #fde68a; }
.stock-badge-ok { background-color: #f0fdf4; color: #10b981; border: 1px solid #bbf7d0; }

/* Badge Flotante */
.badge-cart {
    position: absolute; top: -8px; right: -8px; background: linear-gradient(135deg, #f43f5e, #e11d48);
    color: white; font-size: 11px; font-weight: 900; border-radius: 999px; min-width: 22px; height: 22px;
    display: flex; align-items: center; justify-content: center; border: 2px solid #0f172a;
    box-shadow: 0 4px 10px rgba(225, 29, 72, 0.4); transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.badge-cart.scale-110 { transform: scale(1.2); }
</style>

<!-- Cart overlay -->
<div class="cart-overlay" id="cartOverlay" onclick="closeCart()"></div>

<!-- Cart Sidebar -->
<div class="cart-sidebar" id="cartSidebar">
    <div class="p-4 sm:p-5 md:p-8 border-b border-slate-200/60 flex items-center justify-between bg-white/50 relative z-10">
        <div>
            <h3 class="text-xl sm:text-2xl font-extrabold text-slate-800 outfit-font tracking-tight">Mi Pedido</h3>
            <p class="text-xs font-semibold text-slate-400 mt-1 uppercase tracking-wider">Revisión de Carrito</p>
        </div>
        <button onclick="toggleCart()" class="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-400 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50 transition-all flex items-center justify-center shadow-sm hover:rotate-90">
            <i class="fas fa-times text-lg"></i>
        </button>
    </div>

    <!-- Items -->
    <div class="flex-1 overflow-y-auto p-3 sm:p-5 md:p-8 space-y-3 sm:space-y-4 custom-scrollbar" id="cartItems">
        <div class="text-center py-20 text-slate-400" id="cartEmpty" style="display:none">
            <div class="w-24 h-24 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-6 border border-slate-100">
                <i class="fas fa-shopping-basket text-4xl opacity-30 text-slate-500"></i>
            </div>
            <p class="font-bold text-lg text-slate-600 outfit-font">Tu carrito está vacío</p>
            <p class="text-sm mt-1">¡Explora nuestro catálogo y agrega productos!</p>
        </div>
    </div>

    <!-- Footer checkout -->
    <div class="p-3 sm:p-5 md:p-8 border-t border-slate-200/60 bg-white/80 backdrop-blur-md relative z-10">
        <div class="flex justify-between items-end mb-4 sm:mb-6 bg-slate-50 p-3 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-100">
            <span class="text-slate-500 font-bold uppercase tracking-wider text-[10px] sm:text-xs">Total Estimado</span>
            <span class="text-2xl sm:text-3xl font-black text-sky-600 outfit-font" id="cartTotal">$0.00</span>
        </div>
        
        <div class="relative mb-4 sm:mb-6">
            <i class="fas fa-comment-dots absolute left-3 sm:left-4 top-3 sm:top-4 text-slate-400 text-sm"></i>
            <textarea id="notasCompra" placeholder="Instrucciones especiales..." rows="2"
                class="w-full pl-9 sm:pl-11 pr-3 sm:pr-4 py-2.5 sm:py-3 bg-white border border-slate-200 rounded-xl sm:rounded-2xl text-sm font-medium text-slate-700 outline-none focus:ring-4 focus:ring-sky-500/10 focus:border-sky-500 transition-all resize-none shadow-sm"></textarea>
        </div>
        
        <button onclick="abrirPago()" id="btnCheckout"
            class="w-full py-3.5 sm:py-4 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold rounded-xl sm:rounded-2xl shadow-[0_10px_20px_-10px_rgba(14,165,233,0.5)] hover:shadow-[0_15px_25px_-10px_rgba(14,165,233,0.6)] transition-all transform hover:-translate-y-1 flex items-center justify-center gap-2 sm:gap-3 text-base sm:text-lg outfit-font tracking-wide">
            <i class="fas fa-credit-card"></i> <span>Ir a Pagar</span>
        </button>
        
        <button onclick="toggleCart()" class="w-full mt-4 py-3 text-slate-400 font-bold text-sm hover:text-slate-700 transition-colors">
            ← Seguir explorando
        </button>
    </div>
</div>

<div class="max-w-[1400px] mx-auto space-y-5 sm:space-y-8 lg:space-y-10 pb-6 sm:pb-12">
    <!-- Premium Hero Banner -->
    <div class="relative rounded-xl sm:rounded-[2rem] lg:rounded-[2.5rem] shadow-[0_20px_50px_-12px_rgba(14,165,233,0.1)] border border-white overflow-hidden p-4 sm:p-8 md:p-10 lg:p-14 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-8 lg:gap-10 bg-gradient-to-br from-white via-sky-50/50 to-indigo-50/30">
        <!-- Decoraciones de fondo -->
        <div class="absolute inset-0 overflow-hidden pointer-events-none">
            <div class="absolute -top-32 -right-32 w-96 h-96 bg-gradient-to-br from-sky-400/20 to-indigo-500/20 rounded-full blur-3xl"></div>
            <div class="absolute -bottom-32 -left-32 w-80 h-80 bg-gradient-to-tr from-emerald-400/10 to-sky-500/20 rounded-full blur-3xl"></div>
            <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMTQsIDE2NSwgMjMzLCAwLjA1KSIvPjwvc3ZnPg==')] opacity-60"></div>
        </div>
        
        <div class="z-10 relative max-w-2xl">
            <div class="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white border border-slate-100 shadow-sm mb-6">
                <span class="w-2 h-2 rounded-full bg-sky-500 animate-ping absolute opacity-75"></span>
                <span class="w-2 h-2 rounded-full bg-sky-500 relative"></span>
                <span class="text-[11px] font-black text-slate-700 uppercase tracking-widest">Catálogo Oficial</span>
            </div>
            <h2 class="text-2xl sm:text-3xl md:text-4xl lg:text-6xl font-black text-slate-800 mb-3 sm:mb-4 tracking-tight outfit-font leading-tight">
                Hidratación <br/><span class="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-indigo-600">Premium</span>
            </h2>
            <p class="text-slate-500 text-sm sm:text-base lg:text-lg font-medium max-w-lg leading-relaxed">
                Descubre nuestra exclusiva selección de productos Trigestion. Haz tu pedido en segundos con la máxima calidad directo a tu puerta.
            </p>
        </div>
        
        <!-- Botón carrito flotante en el banner -->
        <button onclick="toggleCart()" id="cartBtn"
            class="z-10 relative flex items-center justify-center gap-2 sm:gap-3 bg-gradient-to-br from-slate-900 to-slate-800 text-white px-5 sm:px-8 py-3.5 sm:py-5 rounded-xl sm:rounded-[1.25rem] font-bold shadow-[0_15px_30px_-10px_rgba(15,23,42,0.5)] hover:shadow-[0_20px_40px_-10px_rgba(15,23,42,0.6)] transition-all transform hover:-translate-y-1 border border-slate-700">
            <div class="relative">
                <i class="fas fa-shopping-bag text-xl sm:text-2xl"></i>
                <span class="badge-cart" id="cartBadge" style="<?= $carrito_cnt > 0 ? '' : 'display:none' ?>">
                    <?= $carrito_cnt ?>
                </span>
            </div>
            <div class="text-left ml-2 hidden sm:block">
                <div class="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Mi Pedido</div>
                <div class="text-base outfit-font">Revisar Carrito</div>
            </div>
        </button>
    </div>

    <?php
    // Cargar saldo de botellones retornables del cliente
    try {
        require_once __DIR__ . '/../../models/DevolucionRetornables.php';
        $devModel = new DevolucionRetornables($db);
        $balancesClientes = $devModel->obtenerBalancesClientes();
        $misBalances = array_filter($balancesClientes, fn($b) => $b['id_usuario'] == $_SESSION['usuario']['id_usuario'] && $b['en_consumo'] > 0);
        
        if (!empty($misBalances)):
        ?>
        <div class="glass-card rounded-xl sm:rounded-[2rem] border border-amber-200/80 p-6 bg-gradient-to-r from-amber-50 to-orange-50/50 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-up">
            <div class="flex items-center gap-4 text-center md:text-left flex-col md:flex-row">
                <div class="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center text-xl shadow-md shadow-amber-200 animate-bounce">
                    <i class="fas fa-hourglass-half"></i>
                </div>
                <div>
                    <h4 class="font-extrabold text-slate-800 text-base">Tienes envases en consumo pendientes de devolución</h4>
                    <p class="text-xs text-slate-500 font-medium mt-0.5">Recuerda entregar los envases vacíos a nuestro repartidor al recibir tu próximo pedido de Trigestion.</p>
                </div>
            </div>
            <div class="flex flex-wrap gap-3 shrink-0">
                <?php foreach ($misBalances as $bal): ?>
                <div class="bg-white border border-amber-200 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-700 flex items-center gap-2 shadow-sm">
                    <span><?= htmlspecialchars($bal['producto_nombre']) ?>:</span>
                    <span class="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-black text-sm"><?= $bal['en_consumo'] ?> uds</span>
                </div>
                <?php endforeach; ?>
            </div>
        </div>
        <?php 
        endif;
    } catch(Exception $e) {}
    ?>

    <!-- ── Widget de Estadísticas de Mis Compras ─────────────────────────────── -->
    <?php
    try {
        $misVentas = $ventaModel->obtenerPorCliente($_SESSION['usuario']['id_usuario']);
        $totalPedidos   = count($misVentas);
        $totalGastado   = array_sum(array_column($misVentas, 'total'));
        $estadosCount   = ['Pendiente' => 0, 'En Proceso' => 0, 'Entregado' => 0, 'Cancelado' => 0];
        foreach ($misVentas as $v) {
            $est = $v['estado'] ?? 'Pendiente';
            if (isset($estadosCount[$est])) $estadosCount[$est]++;
        }
        $pctEntregado   = $totalPedidos > 0 ? round(($estadosCount['Entregado'] / $totalPedidos) * 100) : 0;
        $pctPendiente   = $totalPedidos > 0 ? round(($estadosCount['Pendiente'] / $totalPedidos) * 100) : 0;
        $pctProceso     = $totalPedidos > 0 ? round(($estadosCount['En Proceso'] / $totalPedidos) * 100) : 0;
        $pctCancelado   = $totalPedidos > 0 ? round(($estadosCount['Cancelado'] / $totalPedidos) * 100) : 0;

        if ($totalPedidos > 0):
    ?>
    <div class="glass-card rounded-xl sm:rounded-[2rem] lg:rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.05)] animate-fade-up">
        <div class="p-6 sm:p-8 border-b border-slate-100 flex items-center justify-between">
            <div>
                <h3 class="font-extrabold text-slate-800 text-base sm:text-lg flex items-center gap-2">
                    <i class="fas fa-chart-pie text-sky-500"></i> Mis Estadísticas de Compra
                </h3>
                <p class="text-xs text-slate-400 font-semibold mt-0.5">Resumen de todos tus pedidos en Trigestion</p>
            </div>
            <a href="cliente_compras.php" class="text-xs font-bold text-sky-600 hover:text-indigo-600 transition-colors flex items-center gap-1.5 px-4 py-2 bg-sky-50 hover:bg-indigo-50 rounded-xl border border-sky-100 hover:border-indigo-100">
                Ver Historial <i class="fas fa-arrow-right text-[10px]"></i>
            </a>
        </div>
        <div class="p-6 sm:p-8">
            <!-- KPI row -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                <!-- Total pedidos -->
                <div class="relative bg-gradient-to-br from-slate-50 to-white border border-slate-100 rounded-2xl p-5 overflow-hidden group hover:shadow-md transition-all">
                    <div class="absolute top-0 right-0 w-24 h-24 bg-sky-400/10 rounded-full -mr-6 -mt-6 group-hover:scale-150 transition-transform duration-500"></div>
                    <div class="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center text-lg mb-3"><i class="fas fa-receipt"></i></div>
                    <div class="text-3xl font-black text-slate-800"><?= $totalPedidos ?></div>
                    <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Pedidos</div>
                </div>
                <!-- Total gastado -->
                <div class="relative bg-gradient-to-br from-slate-50 to-white border border-slate-100 rounded-2xl p-5 overflow-hidden group hover:shadow-md transition-all">
                    <div class="absolute top-0 right-0 w-24 h-24 bg-indigo-400/10 rounded-full -mr-6 -mt-6 group-hover:scale-150 transition-transform duration-500"></div>
                    <div class="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-lg mb-3"><i class="fas fa-dollar-sign"></i></div>
                    <div class="text-2xl font-black text-slate-800">$<?= number_format($totalGastado, 0) ?></div>
                    <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Total Gastado</div>
                </div>
                <!-- Entregados -->
                <div class="relative bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 rounded-2xl p-5 overflow-hidden group hover:shadow-md transition-all">
                    <div class="absolute top-0 right-0 w-24 h-24 bg-emerald-400/10 rounded-full -mr-6 -mt-6 group-hover:scale-150 transition-transform duration-500"></div>
                    <div class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-lg mb-3"><i class="fas fa-circle-check"></i></div>
                    <div class="text-3xl font-black text-emerald-700"><?= $estadosCount['Entregado'] ?></div>
                    <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Entregados</div>
                </div>
                <!-- Pendientes + En Proceso -->
                <div class="relative bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-2xl p-5 overflow-hidden group hover:shadow-md transition-all">
                    <div class="absolute top-0 right-0 w-24 h-24 bg-amber-400/10 rounded-full -mr-6 -mt-6 group-hover:scale-150 transition-transform duration-500"></div>
                    <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-lg mb-3"><i class="fas fa-clock"></i></div>
                    <div class="text-3xl font-black text-amber-700"><?= $estadosCount['Pendiente'] + $estadosCount['En Proceso'] ?></div>
                    <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">En Curso</div>
                </div>
            </div>

            <!-- Barra de progreso por estado -->
            <div class="space-y-3">
                <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4">Distribución de pedidos</p>
                <!-- Entregados -->
                <div class="flex items-center gap-4">
                    <span class="text-xs font-bold text-slate-500 w-28 shrink-0 flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0"></span>Entregados</span>
                    <div class="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-700" style="width: <?= $pctEntregado ?>%"></div>
                    </div>
                    <span class="text-xs font-black text-emerald-600 w-10 text-right"><?= $pctEntregado ?>%</span>
                </div>
                <!-- En Proceso -->
                <div class="flex items-center gap-4">
                    <span class="text-xs font-bold text-slate-500 w-28 shrink-0 flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0"></span>En Proceso</span>
                    <div class="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-500 transition-all duration-700" style="width: <?= $pctProceso ?>%"></div>
                    </div>
                    <span class="text-xs font-black text-blue-600 w-10 text-right"><?= $pctProceso ?>%</span>
                </div>
                <!-- Pendientes -->
                <div class="flex items-center gap-4">
                    <span class="text-xs font-bold text-slate-500 w-28 shrink-0 flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"></span>Pendientes</span>
                    <div class="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-700" style="width: <?= $pctPendiente ?>%"></div>
                    </div>
                    <span class="text-xs font-black text-amber-600 w-10 text-right"><?= $pctPendiente ?>%</span>
                </div>
                <?php if ($estadosCount['Cancelado'] > 0): ?>
                <!-- Cancelados -->
                <div class="flex items-center gap-4">
                    <span class="text-xs font-bold text-slate-500 w-28 shrink-0 flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-red-400 shrink-0"></span>Cancelados</span>
                    <div class="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-red-400 to-red-500 transition-all duration-700" style="width: <?= $pctCancelado ?>%"></div>
                    </div>
                    <span class="text-xs font-black text-red-500 w-10 text-right"><?= $pctCancelado ?>%</span>
                </div>
                <?php endif; ?>
            </div>
        </div>
    </div>
    <?php endif; } catch(Exception $e) {} ?>

    <!-- Barra de Búsqueda y Filtros Premium -->
    <div class="flex flex-col xl:flex-row items-center justify-between gap-3 sm:gap-4 lg:gap-6 bg-white p-2 sm:p-3 rounded-xl sm:rounded-[1.5rem] lg:rounded-[2rem] border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sticky top-16 sm:top-20 lg:top-28 z-20">
        
        <!-- Category Filter Pills -->
        <div class="flex flex-wrap gap-1.5 sm:gap-2 px-1 sm:px-2 py-1 w-full xl:w-auto overflow-x-auto">
            <a href="catalogo.php" class="px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-bold text-xs sm:text-[13px] transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap <?= !$filtro_cat ? 'bg-slate-900 text-white shadow-md' : 'bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-800' ?>">
                <i class="fas fa-border-all opacity-70"></i> Todo
            </a>
            <?php foreach($categorias as $cat): ?>
                <?php if(($cat['estado'] ?? 1) == 1): ?>
                <a href="catalogo.php?cat=<?= $cat['id_categoria'] ?>"
                   class="px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-bold text-xs sm:text-[13px] transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap <?= $filtro_cat == $cat['id_categoria'] ? 'bg-slate-900 text-white shadow-md' : 'bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-800' ?>">
                    <span class="w-2 h-2 rounded-full <?= $filtro_cat == $cat['id_categoria'] ? 'bg-sky-400' : 'bg-slate-300' ?>"></span>
                    <?= htmlspecialchars($cat['nombre']) ?>
                </a>
                <?php endif; ?>
            <?php endforeach; ?>
        </div>

        <!-- Buscador Moderno -->
        <div class="relative w-full xl:w-96 shrink-0 group px-1 sm:pr-2 pb-1 sm:pb-2 xl:pb-0 pt-1 sm:pt-2 xl:pt-0">
            <div class="absolute inset-y-0 left-3 sm:left-5 flex items-center pointer-events-none transition-colors group-focus-within:text-sky-500 text-slate-400">
                <i class="fas fa-search text-sm"></i>
            </div>
            <input type="text" id="searchInput" placeholder="Busca por nombre..." onkeyup="filtrarProductos()"
                class="w-full pl-9 sm:pl-12 pr-4 sm:pr-5 py-2.5 sm:py-3.5 bg-slate-50/50 border border-slate-200 rounded-lg sm:rounded-xl focus:ring-4 focus:ring-sky-500/10 focus:border-sky-500 focus:bg-white outline-none transition-all text-slate-700 font-medium text-sm sm:text-[15px] shadow-sm">
            <div class="absolute inset-y-0 right-4 sm:right-6 flex items-center pointer-events-none">
                <span class="text-[10px] font-bold text-slate-400 bg-white border border-slate-200 px-2 py-1 rounded shadow-sm hidden sm:block">/</span>
            </div>
        </div>
    </div>

    <!-- Products Grid -->
    <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-8" id="productsGrid">
        <?php foreach ($productos as $p): ?>
        <?php
            $stock = $p['stock'];
            $sin_stock = $stock <= 0;
            $stock_badge = $sin_stock ? 'stock-badge-0' : ($stock < 5 ? 'stock-badge-low' : 'stock-badge-ok');
            $stock_label = $sin_stock ? 'Sin Stock' : ($stock < 5 ? "Quedan {$stock}" : "Stock: {$stock}");
        ?>
        <div class="product-card glass-card rounded-xl sm:rounded-[1.5rem] lg:rounded-[2rem] border border-slate-100 overflow-hidden premium-shadow hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 group flex flex-col relative <?= $sin_stock ? 'opacity-60 grayscale-[30%]' : '' ?>" data-nombre="<?= strtolower(htmlspecialchars($p['nombre'])) ?>">
            
            <!-- Etiqueta de Stock Flotante -->
            <div class="absolute top-2 right-2 sm:top-5 sm:right-5 z-10">
                <div class="px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-[8px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest shadow-sm backdrop-blur-md bg-white/90 <?= $stock_badge ?>">
                    <?= $stock_label ?>
                </div>
            </div>

            <div class="h-36 sm:h-48 lg:h-64 bg-gradient-to-b from-slate-50 to-white relative overflow-hidden flex items-center justify-center p-3 sm:p-6 border-b border-slate-50">
                <!-- Fondo decorativo del producto -->
                <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.05)_0,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                <?php if(!empty($p['img'])): ?>
                    <img src="<?= htmlspecialchars($p['img']) ?>" alt="Producto" class="max-w-[75%] max-h-[75%] object-contain relative z-[5] group-hover:scale-105 transition-transform duration-700 ease-out drop-shadow-xl">
                <?php else: ?>
                    <div class="w-32 h-32 rounded-full bg-sky-50 flex items-center justify-center relative z-10 group-hover:scale-110 transition-transform duration-700">
                        <i class="fas fa-bottle-water text-6xl text-sky-200"></i>
                    </div>
                <?php endif; ?>
            </div>

            <div class="p-3 sm:p-5 lg:p-8 flex-1 flex flex-col relative bg-white">
                <div class="text-[9px] sm:text-[11px] font-bold text-sky-500 mb-1 sm:mb-2 uppercase tracking-wider sm:tracking-widest flex items-center gap-1 sm:gap-1.5">
                    <span class="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-sky-500"></span>
                    <?= htmlspecialchars($p['categoria_nombre'] ?? 'Agua Purificada') ?>
                </div>
                
                <h3 class="text-sm sm:text-base lg:text-xl font-black text-slate-800 mb-1 sm:mb-2 leading-tight outfit-font line-clamp-2"><?= htmlspecialchars($p['nombre']) ?></h3>
                
                <div class="text-lg sm:text-xl lg:text-2xl font-black text-slate-900 mb-3 sm:mb-6 mt-auto font-mono tracking-tight flex items-end gap-0.5 sm:gap-1">
                    <span class="text-xs sm:text-sm text-slate-400 font-bold pb-0.5 sm:pb-1">$</span><?= number_format($p['precio'], 2) ?>
                </div>

                <?php if ($sin_stock): ?>
                    <div class="w-full py-2.5 sm:py-3 lg:py-4 rounded-lg sm:rounded-[14px] font-bold text-center text-slate-400 bg-slate-50 border border-slate-100 cursor-not-allowed flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm">
                        <i class="fas fa-box-open"></i> Agotado
                    </div>
                <?php else: ?>
                    <button
                        onclick="añadirCarrito(<?= $p['id_producto'] ?>, '<?= htmlspecialchars(addslashes($p['nombre'])) ?>', <?= $p['precio'] ?>, '<?= htmlspecialchars(addslashes($p['img'] ?? '')) ?>')"
                        class="w-full py-2.5 sm:py-3 lg:py-4 rounded-lg sm:rounded-[14px] font-bold text-sky-600 bg-sky-50 hover:bg-sky-500 hover:text-white hover:shadow-[0_10px_20px_-10px_rgba(14,165,233,0.5)] transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 group/btn border border-sky-100 hover:border-sky-500 text-xs sm:text-sm">
                        <i class="fas fa-plus group-hover/btn:rotate-90 transition-transform duration-300"></i> Agregar
                    </button>
                <?php endif; ?>
            </div>
        </div>
        <?php endforeach; ?>

        <?php if (empty($productos)): ?>
            <div class="col-span-full py-24 text-center bg-white rounded-[2.5rem] border border-slate-100 shadow-sm mt-4">
                <div class="w-24 h-24 bg-slate-50 rounded-[1.5rem] flex items-center justify-center mx-auto mb-6 text-slate-300 shadow-inner">
                    <i class="fas fa-boxes-stacked text-4xl"></i>
                </div>
                <h3 class="text-2xl font-black text-slate-700 mb-2 outfit-font">Catálogo Vacío</h3>
                <p class="text-slate-500 font-medium">No se encontraron productos en esta categoría o están agotados.</p>
                <a href="catalogo.php" class="inline-flex items-center gap-2 mt-6 px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors">
                    <i class="fas fa-arrow-left"></i> Ver todo el catálogo
                </a>
            </div>
        <?php endif; ?>
    </div>
</div>

<script>
// ─── Estado local del carrito ───────────────────────────────────────────────
let carrito = <?= json_encode(array_values($carrito)) ?>;

function openCart() {
    document.getElementById('cartSidebar').classList.add('open');
    document.getElementById('cartOverlay').classList.add('open');
    renderCarrito();
}

function closeCart() {
    document.getElementById('cartSidebar').classList.remove('open');
    document.getElementById('cartOverlay').classList.remove('open');
}

function toggleCart() {
    if (document.getElementById('cartSidebar').classList.contains('open')) {
        closeCart();
    } else {
        openCart();
    }
}

function renderCarrito() {
    const container = document.getElementById('cartItems');
    const emptyMsg  = document.getElementById('cartEmpty');
    const totalEl   = document.getElementById('cartTotal');
    const badge     = document.getElementById('cartBadge');
    
    // Header banner badge
    const headerBadge = document.getElementById('cartBadgeHeader');

    // Limpiar items anteriores
    container.querySelectorAll('.cart-item-row').forEach(el => el.remove());

    let total = 0, totalItems = 0;

    if (carrito.length === 0) {
        emptyMsg.style.display = 'block';
    } else {
        emptyMsg.style.display = 'none';
        carrito.forEach(item => {
            const subtotal = parseFloat(item.precio_unitario) * parseInt(item.cantidad);
            total += subtotal;
            totalItems += parseInt(item.cantidad);

            const div = document.createElement('div');
            div.className = 'cart-item-row flex items-center gap-4 p-4 rounded-[1.25rem] border border-slate-100 bg-white shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] transition-all hover:border-sky-200 group relative';
            div.innerHTML = `
                <div class="w-16 h-16 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden flex-shrink-0 p-1">
                    ${item.img ? '<img src="' + item.img + '" class="w-full h-full object-contain mix-blend-multiply">' : '<i class="fas fa-bottle-water text-3xl text-sky-200"></i>'}
                </div>
                <div class="flex-1 min-w-0">
                    <p class="font-bold text-slate-800 text-[13px] truncate pr-6">${item.nombre}</p>
                    <p class="text-[11px] font-bold text-slate-400">$${parseFloat(item.precio_unitario).toFixed(2)} c/u</p>
                    <div class="flex items-center gap-1.5 mt-2.5">
                        <button class="qty-btn" onclick="cambiarCantidad(${item.id_producto}, ${parseInt(item.cantidad) - 1})"><i class="fas fa-minus text-[10px]"></i></button>
                        <span class="text-[13px] font-black text-slate-700 w-6 text-center font-mono">${item.cantidad}</span>
                        <button class="qty-btn" onclick="cambiarCantidad(${item.id_producto}, ${parseInt(item.cantidad) + 1})"><i class="fas fa-plus text-[10px]"></i></button>
                    </div>
                </div>
                <div class="text-right flex-shrink-0 flex flex-col items-end justify-between h-full">
                    <button onclick="eliminarItem(${item.id_producto})" class="w-7 h-7 rounded-full bg-red-50 text-red-400 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center shadow-sm absolute top-3 right-3 opacity-0 group-hover:opacity-100 transform translate-y-1 group-hover:translate-y-0">
                        <i class="fas fa-times text-[10px]"></i>
                    </button>
                    <div class="mt-auto pt-8">
                        <p class="font-black text-slate-800 text-[15px] font-mono">$${subtotal.toFixed(2)}</p>
                    </div>
                </div>`;
            container.appendChild(div);
        });
    }

    totalEl.textContent = '$' + total.toFixed(2);
    
    if (totalItems > 0) {
        badge.textContent = totalItems;
        badge.style.display = 'flex';
        // Add animation class to make it pop
        badge.classList.remove('scale-100');
        badge.classList.add('scale-110');
        setTimeout(() => { badge.classList.remove('scale-110'); badge.classList.add('scale-100'); }, 200);
    } else {
        badge.style.display = 'none';
    }
}

// ─── Añadir al carrito (AJAX) ───────────────────────────────────────────────
function añadirCarrito(id_producto, nombre, precio, img) {
    fetch('../../controllers/VentaController.php?accion=agregar_carrito', {
        method: 'POST',
        headers: {'Content-Type':'application/x-www-form-urlencoded'},
        body: 'id_producto=' + id_producto + '&cantidad=1'
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
        if (data.ok) {
            var idx = carrito.findIndex(function(i) { return i.id_producto == id_producto; });
            if (idx >= 0) {
                carrito[idx].cantidad = parseInt(carrito[idx].cantidad) + 1;
            } else {
                carrito.push({ id_producto: id_producto, nombre: nombre, precio_unitario: precio, img: img, cantidad: 1 });
            }
            renderCarrito();
            openCart();

            Swal.fire({
                toast: true, position: 'top-end', icon: 'success',
                title: 'Producto añadido', text: nombre, showConfirmButton: false, timer: 2000,
                customClass: { popup: 'rounded-[1.5rem] shadow-xl border border-slate-100' }
            });
        } else {
            Swal.fire({ icon:'warning', title:'Atención', text: data.msg,
                confirmButtonColor:'#0ea5e9', customClass:{popup:'rounded-[2rem]'} });
        }
    })
    .catch(function(err) {
        Swal.fire({ icon:'error', title:'Error de conexión', text:'No se pudo comunicar con el servidor.',
            confirmButtonColor:'#0ea5e9', customClass:{popup:'rounded-[2rem]'} });
    });
}

// ─── Cambiar cantidad ───────────────────────────────────────────────────────
function cambiarCantidad(id_producto, nueva_cantidad) {
    fetch('../../controllers/VentaController.php?accion=actualizar_carrito', {
        method: 'POST',
        headers: {'Content-Type':'application/x-www-form-urlencoded'},
        body: 'id_producto=' + id_producto + '&cantidad=' + nueva_cantidad
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
        if (data.ok) {
            carrito = data.carrito;
            renderCarrito();
        }
    });
}

// ─── Eliminar item ──────────────────────────────────────────────────────────
function eliminarItem(id_producto) {
    fetch('../../controllers/VentaController.php?accion=eliminar_carrito', {
        method: 'POST',
        headers: {'Content-Type':'application/x-www-form-urlencoded'},
        body: 'id_producto=' + id_producto
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
        if (data.ok) {
            carrito = data.carrito;
            renderCarrito();
        }
    });
}

// ─── Abrir modal de pago ────────────────────────────────────────────────────
function abrirPago() {
    if (carrito.length === 0) {
        Swal.fire({ icon:'info', title:'Carrito vacío', text:'Agrega al menos un producto.',
            confirmButtonColor:'#0ea5e9', customClass:{popup:'rounded-[2rem]'} });
        return;
    }

    var totalCompra = 0;
    carrito.forEach(function(item) { totalCompra += parseFloat(item.precio_unitario) * parseInt(item.cantidad); });

    // Actualizar resumen en el modal de pago
    var resumen = '';
    carrito.forEach(function(item) {
        resumen += '<div class="flex justify-between text-sm py-1 border-b border-slate-100">' +
            '<span class="text-slate-600 font-medium">' + item.nombre + ' x' + item.cantidad + '</span>' +
            '<span class="font-bold text-slate-800">$' + (parseFloat(item.precio_unitario) * parseInt(item.cantidad)).toFixed(2) + '</span>' +
            '</div>';
    });
    document.getElementById('pagoResumenItems').innerHTML = resumen;
    document.getElementById('pagoTotal').textContent = '$' + totalCompra.toFixed(2);

    // Mostrar modal
    var modal = document.getElementById('modalPago');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    requestAnimationFrame(function() {
        modal.style.opacity = '1';
        document.getElementById('modalPagoContent').style.transform = 'scale(1)';
    });
}

function cerrarModalPago() {
    var modal = document.getElementById('modalPago');
    modal.style.opacity = '0';
    document.getElementById('modalPagoContent').style.transform = 'scale(0.95)';
    setTimeout(function() {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        modal.style.opacity = '';
    }, 300);
}

function seleccionarMetodo(metodo) {
    document.querySelectorAll('.metodo-btn').forEach(function(btn) {
        btn.classList.remove('ring-2', 'ring-sky-500', 'bg-sky-50', 'border-sky-300');
        btn.classList.add('border-slate-200');
    });
    var sel = document.getElementById('metodo_' + metodo);
    if (sel) {
        sel.classList.add('ring-2', 'ring-sky-500', 'bg-sky-50', 'border-sky-300');
        sel.classList.remove('border-slate-200');
    }
    document.getElementById('metodo_pago_input').value = metodo;
}

// ─── Finalizar compra ───────────────────────────────────────────────────────
function finalizarCompra() {
    var metodo = document.getElementById('metodo_pago_input').value;
    if (!metodo) {
        Swal.fire({ icon:'warning', title:'Selecciona un método de pago', confirmButtonColor:'#0ea5e9' });
        return;
    }

    var notas = document.getElementById('notasCompra').value;
    var btnPagar = document.getElementById('btnPagar');
    btnPagar.disabled = true;
    btnPagar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';

    fetch('../../controllers/VentaController.php?accion=finalizar_compra', {
        method: 'POST',
        headers: {'Content-Type':'application/x-www-form-urlencoded'},
        body: 'notas=' + encodeURIComponent(notas) + '&metodo_pago=' + encodeURIComponent(metodo)
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
        btnPagar.disabled = false;
        btnPagar.innerHTML = '<i class="fas fa-check-circle"></i> Confirmar y Pagar';

        if (data.ok) {
            carrito = [];
            renderCarrito();
            closeCart();
            cerrarModalPago();
            mostrarFactura(data.factura);
        } else {
            Swal.fire({ icon:'error', title:'Error al procesar', text: data.msg,
                confirmButtonColor:'#0ea5e9', customClass:{popup:'rounded-[2rem]'} });
        }
    })
    .catch(function() {
        btnPagar.disabled = false;
        btnPagar.innerHTML = '<i class="fas fa-check-circle"></i> Confirmar y Pagar';
        Swal.fire({ icon:'error', title:'Error de conexión', text:'No se pudo procesar tu pedido.',
            confirmButtonColor:'#0ea5e9', customClass:{popup:'rounded-[2rem]'} });
    });
}

// ─── Generar HTML de factura (reutilizable para modal e impresión) ──────────
function buildFacturaHTML(f, forPrint) {
    var iconos  = { 'Efectivo':'fa-money-bill-wave','Transferencia':'fa-building-columns','Tarjeta':'fa-credit-card' };
    var icono   = iconos[f.metodo_pago] || 'fa-receipt';
    var numFact = 'MOO-' + String(f.id_venta).padStart(6,'0');

    var filas = '', subtotal = 0;
    (f.items||[]).forEach(function(it){
        var s = parseFloat(it.precio_unitario)*parseInt(it.cantidad);
        subtotal += s;
        filas +=
            '<tr style="border-bottom:1px solid #f1f5f9">' +
            '<td style="padding:12px 16px">' +
              '<div style="font-weight:700;color:#1e293b;font-size:13px">'+(it.producto_nombre||'Producto')+'</div>' +
              '<div style="font-size:11px;color:#94a3b8;margin-top:2px">Precio unitario: $'+parseFloat(it.precio_unitario).toFixed(2)+'</div>' +
            '</td>' +
            '<td style="padding:12px 16px;text-align:center">' +
              '<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;background:#f1f5f9;border-radius:8px;font-weight:900;font-size:13px;color:#334155">'+it.cantidad+'</span>' +
            '</td>' +
            '<td style="padding:12px 16px;text-align:right;font-weight:900;color:#0f172a;font-size:14px">$'+s.toFixed(2)+'</td>' +
            '</tr>';
    });
    var iva   = subtotal * 0.19;
    var total = subtotal || parseFloat(f.total)||0;

    var metodoBg = {'Efectivo':'#f0fdf4','Transferencia':'#eff6ff','Tarjeta':'#faf5ff'}[f.metodo_pago]||'#f8fafc';
    var metodoCl = {'Efectivo':'#16a34a','Transferencia':'#2563eb','Tarjeta':'#9333ea'}[f.metodo_pago]||'#64748b';
    var metodoBd = {'Efectivo':'#bbf7d0','Transferencia':'#bfdbfe','Tarjeta':'#e9d5ff'}[f.metodo_pago]||'#e2e8f0';

    return `
    <div style="font-family:'Outfit',sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:${forPrint?'0':'24px'};overflow:hidden;box-shadow:${forPrint?'none':'0 25px 60px -15px rgba(0,0,0,.15)'}">

      <!-- Banda superior degradada -->
      <div style="background:linear-gradient(135deg,#0ea5e9 0%,#4f46e5 100%);padding:32px 32px 24px;position:relative;overflow:hidden">
        <div style="position:absolute;top:-40px;right:-40px;width:180px;height:180px;background:rgba(255,255,255,.08);border-radius:50%"></div>
        <div style="position:absolute;bottom:-60px;left:60px;width:140px;height:140px;background:rgba(255,255,255,.05);border-radius:50%"></div>

        <div style="display:flex;justify-content:space-between;align-items:flex-start;position:relative;z-index:1">
          <!-- Logo -->
          <div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
              <div style="width:48px;height:48px;background:rgba(255,255,255,.2);border-radius:14px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.3)">
                <i class="fas fa-droplet" style="color:#fff;font-size:20px"></i>
              </div>
              <div>
                <div style="font-size:26px;font-weight:900;color:#fff;line-height:1;letter-spacing:-1px">TRIGESTION</div>
                <div style="font-size:11px;color:rgba(255,255,255,.7);font-weight:600;letter-spacing:1px;text-transform:uppercase">Agua Purificada Premium</div>
              </div>
            </div>
            <div style="font-size:11px;color:rgba(255,255,255,.6);margin-top:4px">NIT: 900.123.456-7 &nbsp;·&nbsp; Tel: (601) 123-4567</div>
            <div style="font-size:11px;color:rgba(255,255,255,.6)">contacto@trigestion.com &nbsp;·&nbsp; www.trigestion.com</div>
          </div>
          <!-- Número factura -->
          <div style="text-align:right">
            <div style="background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.25);border-radius:16px;padding:12px 20px;backdrop-filter:blur(8px)">
              <div style="font-size:10px;font-weight:800;color:rgba(255,255,255,.7);text-transform:uppercase;letter-spacing:2px">Factura</div>
              <div style="font-size:22px;font-weight:900;color:#fff;line-height:1.2;letter-spacing:-0.5px">${numFact}</div>
            </div>
            <div style="font-size:11px;color:rgba(255,255,255,.7);margin-top:8px">Fecha: ${f.fecha}</div>
            <div style="font-size:11px;color:rgba(255,255,255,.7)">Estado: <span style="color:#fde68a;font-weight:700">Pendiente</span></div>
          </div>
        </div>
      </div>

      <!-- Cuerpo -->
      <div style="padding:28px 32px">

        <!-- Datos cliente + pago -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px">
          <div style="background:#f8fafc;border-radius:16px;padding:18px;border:1px solid #e2e8f0">
            <div style="font-size:10px;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px">Facturado a</div>
            <div style="font-size:15px;font-weight:900;color:#0f172a;margin-bottom:6px">${f.cliente}</div>
            ${f.email    ? `<div style="font-size:12px;color:#64748b;margin-bottom:3px"><i class="fas fa-envelope" style="color:#cbd5e1;margin-right:6px;width:12px"></i>${f.email}</div>` : ''}
            ${f.telefono ? `<div style="font-size:12px;color:#64748b;margin-bottom:3px"><i class="fas fa-phone" style="color:#cbd5e1;margin-right:6px;width:12px"></i>${f.telefono}</div>` : ''}
            ${f.direccion? `<div style="font-size:12px;color:#64748b"><i class="fas fa-map-marker-alt" style="color:#cbd5e1;margin-right:6px;width:12px"></i>${f.direccion}</div>` : ''}
          </div>
          <div style="background:#f8fafc;border-radius:16px;padding:18px;border:1px solid #e2e8f0">
            <div style="font-size:10px;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px">Método de Pago</div>
            <div style="display:inline-flex;align-items:center;gap:8px;background:${metodoBg};border:1px solid ${metodoBd};border-radius:12px;padding:8px 14px;margin-bottom:10px">
              <i class="fas ${icono}" style="color:${metodoCl};font-size:14px"></i>
              <span style="font-weight:800;color:${metodoCl};font-size:13px">${f.metodo_pago}</span>
            </div>
            ${f.notas ? `<div style="font-size:11px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:8px 10px;margin-top:6px"><i class="fas fa-comment-dots" style="margin-right:5px;color:#f59e0b"></i>${f.notas}</div>` : ''}
          </div>
        </div>

        <!-- Tabla productos -->
        <div style="border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;margin-bottom:20px">
          <table style="width:100%;border-collapse:collapse">
            <thead>
              <tr style="background:#0f172a">
                <th style="padding:13px 16px;text-align:left;font-size:10px;font-weight:800;color:rgba(255,255,255,.7);text-transform:uppercase;letter-spacing:1.5px">Producto</th>
                <th style="padding:13px 16px;text-align:center;font-size:10px;font-weight:800;color:rgba(255,255,255,.7);text-transform:uppercase;letter-spacing:1.5px">Cant.</th>
                <th style="padding:13px 16px;text-align:right;font-size:10px;font-weight:800;color:rgba(255,255,255,.7);text-transform:uppercase;letter-spacing:1.5px">Subtotal</th>
              </tr>
            </thead>
            <tbody style="background:#fff">${filas}</tbody>
          </table>
        </div>

        <!-- Totales -->
        <div style="background:#f8fafc;border-radius:16px;padding:20px;border:1px solid #e2e8f0;margin-bottom:20px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px">
            <span style="font-size:13px;color:#64748b;font-weight:500">Subtotal</span>
            <span style="font-size:13px;font-weight:700;color:#334155">$${subtotal.toFixed(2)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-bottom:12px">
            <span style="font-size:13px;color:#64748b;font-weight:500">IVA (19%)</span>
            <span style="font-size:13px;font-weight:700;color:#334155">$${iva.toFixed(2)}</span>
          </div>
          <div style="border-top:2px solid #e2e8f0;padding-top:14px;display:flex;justify-content:space-between;align-items:center">
            <span style="font-size:13px;font-weight:900;color:#0f172a;text-transform:uppercase;letter-spacing:1px">Total a Pagar</span>
            <span style="font-size:32px;font-weight:900;color:#0284c7;line-height:1">$${total.toFixed(2)}</span>
          </div>
        </div>

        <!-- Pie -->
        <div style="text-align:center;padding:16px;background:linear-gradient(135deg,#f0f9ff,#eef2ff);border-radius:14px;border:1px solid #e0f2fe">
          <div style="font-size:13px;font-weight:700;color:#0369a1;margin-bottom:4px">¡Gracias por tu compra!</div>
          <div style="font-size:11px;color:#64748b">TRIGESTION · Agua Purificada Premium · Orden #${f.id_venta}</div>
          <div style="font-size:10px;color:#94a3b8;margin-top:4px">Este documento es un comprobante de tu pedido. Guárdalo para cualquier consulta.</div>
        </div>

      </div>
    </div>`;
}

// ─── Mostrar factura ────────────────────────────────────────────────────────
function mostrarFactura(f) {
    document.getElementById('facturaContenido').innerHTML = buildFacturaHTML(f, false);

    var modal = document.getElementById('modalFactura');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    requestAnimationFrame(function() {
        modal.style.opacity = '1';
        document.getElementById('modalFacturaContent').style.transform = 'scale(1)';
    });
}

function cerrarFactura() {
    var modal = document.getElementById('modalFactura');
    modal.style.opacity = '0';
    document.getElementById('modalFacturaContent').style.transform = 'scale(0.95)';
    setTimeout(function() {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        modal.style.opacity = '';
        window.location.href = 'cliente_compras.php';
    }, 300);
}

function imprimirFactura() {
    // Recuperar los datos de la factura del contenido actual
    var ventana = window.open('', '_blank', 'width=700,height=850');
    ventana.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Factura Trigestion</title>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Outfit',sans-serif;background:#f1f5f9;padding:24px}
  @media print{
    body{background:#fff;padding:0}
    .no-print{display:none!important}
    *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
  }
</style>
</head>
<body>
${document.getElementById('facturaContenido').innerHTML}
<div class="no-print" style="max-width:600px;margin:16px auto 0">
  <button onclick="window.print()" style="background:linear-gradient(135deg,#0ea5e9,#4f46e5);color:#fff;border:none;padding:16px;border-radius:14px;font-weight:900;cursor:pointer;width:100%;font-size:15px;font-family:'Outfit',sans-serif;letter-spacing:.5px">
    <i class="fas fa-print"></i> &nbsp; Imprimir Factura
  </button>
</div>
</body></html>`);
    ventana.document.close();
}

// ─── Buscador en tiempo real ────────────────────────────────────────────────
function filtrarProductos() {
    const query = document.getElementById('searchInput').value.toLowerCase();
    const cards = document.querySelectorAll('.product-card');
    let visibles = 0;
    
    cards.forEach(card => {
        const nombre = card.getAttribute('data-nombre');
        if (nombre.includes(query)) {
            card.style.display = 'flex';
            visibles++;
        } else {
            card.style.display = 'none';
        }
    });

    let emptyMsgJS = document.getElementById('noProductsMsgJS');
    if (visibles === 0 && cards.length > 0) {
        if (!emptyMsgJS) {
            const grid = document.getElementById('productsGrid');
            grid.insertAdjacentHTML('beforeend', `
                <div id="noProductsMsgJS" class="col-span-full py-20 text-center animate-fade-in bg-white rounded-[2rem] shadow-sm border border-slate-100">
                    <div class="w-20 h-20 bg-slate-50 rounded-[1.2rem] flex items-center justify-center mx-auto mb-5 text-slate-300 border border-slate-100">
                        <i class="fas fa-search text-3xl"></i>
                    </div>
                    <h3 class="text-xl font-bold text-slate-700 mb-1 outfit-font">No hay coincidencias</h3>
                    <p class="text-slate-500 font-medium text-sm">Prueba buscar con otros términos.</p>
                </div>
            `);
        } else {
            emptyMsgJS.style.display = 'block';
        }
    } else if (emptyMsgJS) {
        emptyMsgJS.style.display = 'none';
    }
}

// Renderizar al cargar (por si hay items en sesión)
renderCarrito();
</script>

<!-- ══ MODAL Método de Pago ══ -->
<div id="modalPago" class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm hidden z-[200] items-center justify-center p-4 opacity-0 transition-opacity duration-300">
    <div id="modalPagoContent" class="bg-white rounded-[2rem] w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl transform scale-95 transition-transform duration-300 border border-slate-100">

        <!-- Header -->
        <div class="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-sky-500 to-indigo-600 rounded-t-[2rem]">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white">
                    <i class="fas fa-credit-card text-lg"></i>
                </div>
                <div>
                    <h3 class="text-xl font-black text-white">Método de Pago</h3>
                    <p class="text-white/70 text-xs font-medium">Elige cómo quieres pagar</p>
                </div>
            </div>
            <button onclick="cerrarModalPago()" class="w-9 h-9 rounded-full bg-white/20 text-white hover:bg-white hover:text-rose-500 transition-all flex items-center justify-center">
                <i class="fas fa-times"></i>
            </button>
        </div>

        <div class="p-6 space-y-5">
            <!-- Resumen del pedido -->
            <div class="bg-slate-50 rounded-2xl p-4">
                <p class="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Resumen del Pedido</p>
                <div id="pagoResumenItems" class="space-y-1"></div>
                <div class="flex justify-between items-center mt-3 pt-3 border-t border-slate-200">
                    <span class="font-black text-slate-700 uppercase text-xs tracking-wider">Total</span>
                    <span class="text-2xl font-black text-sky-600" id="pagoTotal">$0.00</span>
                </div>
            </div>

            <!-- Métodos de pago -->
            <div>
                <p class="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Selecciona un método</p>
                <input type="hidden" id="metodo_pago_input" value="">
                <div class="grid grid-cols-3 gap-3">
                    <button id="metodo_Efectivo" onclick="seleccionarMetodo('Efectivo')"
                        class="metodo-btn flex flex-col items-center gap-2 p-4 rounded-2xl border-2 border-slate-200 hover:border-sky-300 hover:bg-sky-50 transition-all cursor-pointer">
                        <div class="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 text-xl">
                            <i class="fas fa-money-bill-wave"></i>
                        </div>
                        <span class="text-xs font-black text-slate-700">Efectivo</span>
                    </button>
                    <button id="metodo_Transferencia" onclick="seleccionarMetodo('Transferencia')"
                        class="metodo-btn flex flex-col items-center gap-2 p-4 rounded-2xl border-2 border-slate-200 hover:border-sky-300 hover:bg-sky-50 transition-all cursor-pointer">
                        <div class="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 text-xl">
                            <i class="fas fa-building-columns"></i>
                        </div>
                        <span class="text-xs font-black text-slate-700">Transferencia</span>
                    </button>
                    <button id="metodo_Tarjeta" onclick="seleccionarMetodo('Tarjeta')"
                        class="metodo-btn flex flex-col items-center gap-2 p-4 rounded-2xl border-2 border-slate-200 hover:border-sky-300 hover:bg-sky-50 transition-all cursor-pointer">
                        <div class="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 text-xl">
                            <i class="fas fa-credit-card"></i>
                        </div>
                        <span class="text-xs font-black text-slate-700">Tarjeta</span>
                    </button>
                </div>
            </div>

            <!-- Botón confirmar -->
            <button id="btnPagar" onclick="finalizarCompra()"
                class="w-full py-4 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-sky-500/30 hover:shadow-xl transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 text-base">
                <i class="fas fa-check-circle"></i> Confirmar y Pagar
            </button>
            <button onclick="cerrarModalPago()" class="w-full py-3 text-slate-400 font-bold text-sm hover:text-slate-700 transition-colors">
                ← Volver al carrito
            </button>
        </div>
    </div>
</div>

<!-- ══ MODAL Factura ══ -->
<div id="modalFactura" class="fixed inset-0 bg-slate-900/60 backdrop-blur-md hidden z-[300] items-center justify-center p-4 opacity-0 transition-opacity duration-300">
    <div id="modalFacturaContent" class="w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl transform scale-95 transition-transform duration-300 rounded-[24px]">

        <!-- Botones flotantes -->
        <div class="flex justify-end gap-2 mb-3 no-print">
            <button onclick="imprimirFactura()" class="flex items-center gap-2 px-4 py-2 bg-white text-sky-600 font-bold rounded-xl shadow-lg hover:bg-sky-500 hover:text-white transition-all text-sm border border-sky-100">
                <i class="fas fa-print"></i> Imprimir
            </button>
            <button onclick="cerrarFactura()" class="flex items-center gap-2 px-4 py-2 bg-white text-slate-500 font-bold rounded-xl shadow-lg hover:bg-rose-500 hover:text-white transition-all text-sm border border-slate-100">
                <i class="fas fa-times"></i> Cerrar
            </button>
        </div>

        <div id="facturaContenido"></div>

        <!-- Botones inferiores -->
        <div class="flex gap-3 mt-3 no-print">
            <button onclick="imprimirFactura()" class="flex-1 py-3.5 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
                <i class="fas fa-print"></i> Imprimir Factura
            </button>
            <button onclick="cerrarFactura()" class="flex-1 py-3.5 bg-white text-slate-600 font-bold rounded-2xl shadow-lg hover:bg-slate-50 transition-all flex items-center justify-center gap-2 border border-slate-200">
                <i class="fas fa-bag-shopping"></i> Ver mis pedidos
            </button>
        </div>
    </div>
</div>

<?php require_once __DIR__. '/../layouts/footer.php'; ?>
