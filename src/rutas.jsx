import { Navigate } from 'react-router-dom';
import { Rol } from './lib/enums.js';
import Layout from './layout/Layout.jsx';
import AdminPage from './pages/AdminPage.jsx';
import ApplyPage from './pages/ApplyPage.jsx';
import ChooseRolePage from './pages/ChooseRolePage.jsx';
import CollaboratorProfilePage from './pages/CollaboratorProfilePage.jsx';
import EditProjectPage from './pages/EditProjectPage.jsx';
import ExploreProjectsPage from './pages/ExploreProjectsPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MessagesPage from './pages/MessagesPage.jsx';
import MyActivityLayout from './pages/MyActivityLayout.jsx';
import MyApplicationsPage from './pages/MyApplicationsPage.jsx';
import MyCollaborationsPage from './pages/MyCollaborationsPage.jsx';
import MyOrganizationPage from './pages/MyOrganizationPage.jsx';
import MyProfilePage from './pages/MyProfilePage.jsx';
import MyProjectsPage from './pages/MyProjectsPage.jsx';
import NewProjectPage from './pages/NewProjectPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProjectManagementLayout from './pages/ProjectManagementLayout.jsx';
import ProjectPage from './pages/ProjectPage.jsx';
import ProjectProfilesPage from './pages/ProjectProfilesPage.jsx';
import ProjectProgressPage from './pages/ProjectProgressPage.jsx';
import ProjectTeamPage from './pages/ProjectTeamPage.jsx';
import ReceivedApplicationsPage from './pages/ReceivedApplicationsPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SearchCollaboratorsPage from './pages/SearchCollaboratorsPage.jsx';
import SendMessagePage from './pages/SendMessagePage.jsx';
import SessionExpiredPage from './pages/SessionExpiredPage.jsx';
import UnexpectedErrorPage from './pages/UnexpectedErrorPage.jsx';
import RutaPrivada from './sesion/RutaPrivada.jsx';

/*
 * Mapa de rutas (N-107). Sale de docs/ux/mapa-sitio.md: rutas en español, en minúscula y sin tildes (D30).
 * Todas van dentro del Layout (cabecera, pie y, con sesión, la barra inferior), salvo /catalogo.
 *
 * Rutas privadas: cada grupo va envuelto en <RutaPrivada roles={[…]} />. HOY RutaPrivada no protege nada (solo
 * dibuja sus rutas hijas): la protección la conecta Tomás en src/sesion/RutaPrivada.jsx (X-09) y no hace falta
 * tocar este archivo. Sin sesión llevará a Ingresar con la ruta de origen; con otro rol, «Sin permiso (403)».
 *
 * Inicio de cada rol (D28): /mi-actividad/postulaciones (persona colaboradora), /mis-proyectos (colectivo) y
 * /admin (administración, provisoria: decisión de Nico del 14/11/2026).
 * Lo calcula inicioDe(rol) en src/layout/destinos.js.
 *
 * El 403 y el error de red no tienen ruta: reemplazan a la pantalla sin cambiar la URL.
 *
 * Si una página falla al dibujarse (o falla la carga de /catalogo), el `errorElement` muestra UnexpectedErrorPage
 * en español: dentro del marco para las rutas del Layout, y en un <main> solo para /catalogo.
 */
export const rutas = [
  {
    element: <Layout />,
    errorElement: <UnexpectedErrorPage />,
    children: [
      // ---------- Públicas (también se ven con sesión) ----------
      { index: true, element: <HomePage /> },
      { path: 'proyectos', element: <ExploreProjectsPage /> },
      // Una sola ruta (decisión 23): las secciones van por hash (#perfiles, #equipo, #avance).
      { path: 'proyectos/:id', element: <ProjectPage /> },
      { path: 'ingresar', element: <LoginPage /> },
      { path: 'registro', element: <ChooseRolePage /> },
      // :rol es 'colaboradora' o 'colectivo'; otro valor muestra la 404.
      // Acepta ?paso=N (1 a 3). Para Tomás (ficha de N-114), decisión de Nico del 14/11/2026: cada paso del
      // Stepper va en la URL, así «atrás» del navegador vuelve un paso y recargar no pierde el paso. Avanzar
      // agrega una entrada al historial (setSearchParams({ paso }), sin replace). El borrador se sigue guardando
      // en sessionStorage. Hoy la página provisoria solo muestra «Paso N de 3» (sin ?paso o con un valor fuera
      // de 1 a 3, el paso 1).
      { path: 'registro/:rol', element: <RegisterPage /> },
      { path: 'sesion-vencida', element: <SessionExpiredPage /> },

      // ---------- Privadas: persona colaboradora ----------
      {
        element: <RutaPrivada roles={[Rol.COLABORADORA]} />,
        children: [
          {
            path: 'mi-actividad',
            element: <MyActivityLayout />,
            children: [
              { index: true, element: <Navigate to="postulaciones" replace /> },
              { path: 'postulaciones', element: <MyApplicationsPage /> },
              { path: 'colaboraciones', element: <MyCollaborationsPage /> },
            ],
          },
          { path: 'proyectos/:id/postular/:perfilId', element: <ApplyPage /> },
          { path: 'perfil', element: <MyProfilePage /> },
          // Compartida con sesión, pero por ahora solo de la persona colaboradora: el colectivo no recibe mensajes
          // y sus enviados son un extra P2 (mapa del sitio, «Mensajes según el rol»).
          { path: 'mensajes', element: <MessagesPage /> },
        ],
      },

      // ---------- Privadas: colectivo ----------
      {
        element: <RutaPrivada roles={[Rol.COLECTIVO]} />,
        children: [
          { path: 'mis-proyectos', element: <MyProjectsPage /> },
          { path: 'mis-proyectos/nuevo', element: <NewProjectPage /> },
          {
            path: 'mis-proyectos/:id',
            element: <ProjectManagementLayout />,
            children: [
              // Se llega a lo que tiene pendientes (D28).
              { index: true, element: <Navigate to="postulaciones" replace /> },
              { path: 'postulaciones', element: <ReceivedApplicationsPage /> },
              { path: 'perfiles', element: <ProjectProfilesPage /> },
              { path: 'equipo', element: <ProjectTeamPage /> },
              { path: 'avance', element: <ProjectProgressPage /> },
              { path: 'editar', element: <EditProjectPage /> },
            ],
          },
          { path: 'colaboradoras', element: <SearchCollaboratorsPage /> },
          { path: 'colaboradoras/:id', element: <CollaboratorProfilePage /> },
          { path: 'colaboradoras/:id/mensaje', element: <SendMessagePage /> },
          { path: 'organizacion', element: <MyOrganizationPage /> },
        ],
      },

      // ---------- Privadas: administración (provisoria) ----------
      // Decisión de Nico del 14/11/2026: después de ingresar, el rol ADMIN llega acá. Sin pantallas de
      // administración en el alcance de la Entrega 3: la página solo dice que es provisoria.
      // TODO(X-09, Tomás): la protege RutaPrivada como a los demás grupos; no hace falta tocar este archivo.
      {
        element: <RutaPrivada roles={[Rol.ADMIN]} />,
        children: [{ path: 'admin', element: <AdminPage /> }],
      },

      // ---------- No existe (404) ----------
      // En producción /catalogo también cae acá (D19).
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  // /catalogo existe solo en desarrollo (D19): en el build de producción import.meta.env.DEV es false, la rama
  // se elimina y el import dinámico no genera ningún archivo en dist.
  ...(import.meta.env.DEV
    ? [
        {
          path: '/catalogo/*',
          lazy: () => import('./catalogo/cargar.js').then((m) => m.cargarCatalogo()),
          // Al abrir /catalogo directo, React Router avisa si no hay qué dibujar mientras carga: no se dibuja nada.
          HydrateFallback: () => null,
          errorElement: <UnexpectedErrorPage sinMarco />,
        },
      ]
    : []),
];
