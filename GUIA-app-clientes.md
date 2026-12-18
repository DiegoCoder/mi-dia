# App para tus clientes: cómo ponerla online (gratis)

Son 3 partes:

- **App del cliente** (`/clientes/`): cada cliente entra con su mail y ve su dieta y su rutina del día para tachar, con tus videos de YouTube, fotos de las comidas, los reemplazos (plan $800), el check-in semanal, su progreso y la Escuela (plan $800).
- **Tu panel** (`/panel/`): desde la compu activás clientes, les armás la dieta y la rutina, cargás tus videos, alimentos y clases, y respondés los check-ins. Lo que guardás le aparece al cliente la próxima vez que abre la app.
- **La base de datos** (Supabase, plan gratis): donde queda todo guardado.

Cuando esté online, los links van a ser:

- App del cliente: https://diegocoder.github.io/mi-dia/clientes/
- Tu panel: https://diegocoder.github.io/mi-dia/panel/

---

## Paso 1. Crear la base en Supabase (10 minutos, una sola vez)

1. Entrá a https://supabase.com y tocá **Start your project**. Registrate con tu cuenta de GitHub.
2. Tocá **New project**.
   - Name: `app-clientes`
   - Database password: inventá una y guardala (no la vas a usar seguido).
   - Region: **South America (São Paulo)**, que es la más cerca.
   - Plan: **Free**.
3. Esperá un par de minutos a que diga que está listo.

## Paso 2. Crear las tablas

1. En el menú de la izquierda entrá a **SQL Editor** y tocá **New query**.
2. Abrí el archivo [`supabase/schema.sql`](supabase/schema.sql), copiá **todo** y pegalo.
3. Tocá **Run**. Tiene que decir "Success". (Si lo corrés dos veces no pasa nada.)

## Paso 3. Configurar el ingreso

1. Menú **Authentication** > **Sign In / Providers** > **Email**: apagá **Confirm email** y guardá.
   Así el cliente entra directo cuando se registra. (Con el plan gratis, Supabase manda muy pocos mails por hora, así que conviene no depender de eso.)
2. Menú **Authentication** > **URL Configuration**: en **Site URL** poné `https://diegocoder.github.io/mi-dia/clientes/` y guardá.

## Paso 4. Conectar la app con tu base

1. Menú **Project Settings** > **API Keys** (o **Data API**). Copiá:
   - **Project URL** (algo como `https://abcd1234.supabase.co`)
   - **Publishable key** (empieza con `sb_publishable_...`; en proyectos viejos se llama **anon public**)
2. Mandámelos por el chat y lo conecto yo. O, si querés hacerlo vos, en GitHub abrí `config.js`, tocá el lápiz, pegá los dos datos donde dice, poné tu WhatsApp y guardá con **Commit changes**.

> La publishable key es pública, está bien que vaya en la app. **Nunca** pegues ni mandes la *secret key* ni la *service_role key*.

## Paso 5. Crear tu usuario de coach

1. Entrá a la app del cliente (https://diegocoder.github.io/mi-dia/clientes/), tocá **Es mi primera vez: crear cuenta** y registrate con tu mail.
2. Volvé a Supabase > **SQL Editor** > **New query**, pegá esta línea con **tu** mail y tocá **Run**:

   ```sql
   update public.profiles set role = 'coach', active = true where email = 'TU_MAIL@gmail.com';
   ```

3. Entrá a tu panel: https://diegocoder.github.io/mi-dia/panel/ con ese mail y contraseña.

## Paso 6. Cargar lo tuyo (la primera vez)

En el panel, en este orden:

1. **Videos de ejercicios**: cada ejercicio con el link de tu video de YouTube (sirven los Shorts y los videos "no listados").
2. **Alimentos**: los que más usás, con cantidad, macros y foto.
3. **Plantillas**: armá tus planes base (por ejemplo "Definición 2.000 kcal, 4 días"). Al escribir un alimento o ejercicio que ya está cargado, se completan solos los macros, la foto y el video.
4. **Escuela**: tus clases. Las marcadas **$800** solo las ven los clientes de ese plan.

## Paso 7. Sumar un cliente

1. Le pasás el link de la app: https://diegocoder.github.io/mi-dia/clientes/
2. Se registra con su nombre, WhatsApp, mail y contraseña. Le aparece "¡Ya casi!".
3. En tu panel aparece arriba en **Clientes** > "Esperando que los actives". Tocás **Armar plan y activar**.
4. Cargás una plantilla (o armás el plan), ajustás y tocás **Guardar y actualizar en la app del cliente**.
5. Arriba elegís **Activo** y el plan (**$500** o **$800**) y tocás **Guardar datos**.
6. Le avisás por WhatsApp (hay un botón) que ya puede entrar.

Para instalarla en el celu: en iPhone, Safari > Compartir > **Agregar a inicio**. En Android, Chrome > menú > **Agregar a la pantalla principal**.

## El día a día

- **Clientes**: ves de un vistazo el cumplimiento de los últimos 7 días de cada uno, cuándo mandó el último check-in y quién está atrasado.
- **Check-ins**: los nuevos aparecen con un número. Ves peso (y cuánto cambió), cintura, cómo se sintió y las fotos. Escribís la respuesta y le aparece en su app.
- **Cambiar un plan**: entrás a la ficha, cambiás y guardás. El cliente lo ve la próxima vez que abre la app. Arriba de su app puede ver tu **mensaje** (lo escribís en la pestaña Dieta).

## Qué tiene el plan gratis

Datos de la página de precios de Supabase (diciembre 2026). Pueden cambiar:

- Base de datos: 500 MB (te alcanza para miles de clientes, porque son solo textos).
- Fotos: 1 GB. La app achica cada foto antes de subirla (unos 150 a 250 KB), así que entran unas 4.000 a 6.000 fotos de check-in.
- Hasta 50.000 usuarios por mes.
- **Ojo:** si nadie usa la app durante 1 semana, Supabase pausa el proyecto. Con clientes que entran todos los días no pasa. Si alguna vez pasa, entrás a supabase.com y tocás **Restore**.
- Los videos siguen en tu YouTube y GitHub Pages es gratis.

Si un día pasás los límites, el plan Pro de Supabase cuesta USD 25 por mes.

---

# Actualización 2: formulario, calculadora y generador de dietas

## Qué cambia

- **El cliente se activa solo.** Se registra y le aparece un formulario de 6 pasos: datos (sexo, edad, altura, peso, cintura), actividad, días de gym y experiencia, objetivo, tipo de dieta, alergias, cuántas comidas hace, cuánto tiempo tiene para cocinar, qué le gusta y qué no.
- **Calculadora.** Con esos datos calcula sus calorías y macros (fórmula Mifflin-St Jeor, ajustada por actividad, días de entreno y objetivo). Tiene un mínimo seguro de calorías (1.200 mujeres, 1.500 hombres). Con sobrepeso, la proteína se calcula sobre un peso ajustado.
- **Generador de dieta.** Arma cada comida con 3 opciones del recetario, respetando su dieta, alergias y lo que no le gusta, y ajusta los gramos para que le den sus macros. Cada opción tiene foto (si la subiste), ingredientes con cantidades y el paso a paso.
- **Rutina automática.** Según los días de gym: 2 o 3 días full body, 4 días torso/pierna, 5 días torso/pierna + empuje/tirón, 6 días empuje/tirón/pierna. Las series y la intensidad cambian según la experiencia.
- **Su peso inicial** queda como primer check-in, así el gráfico arranca desde el día uno.
- **En el panel:**
  - **Clientes:** ves su objetivo y si le falta el formulario. En la ficha ves todo lo que contestó y sus números, y tenés dos botones: "Rearmar la dieta y la rutina con estos datos" y "Pedirle que complete el formulario de nuevo".
  - **Dieta:** cada comida muestra sus opciones. Podés cambiar ingredientes y gramos (los macros se recalculan solos), editar el paso a paso y sumar opciones del recetario.
  - **Recetas:** 56 recetas para editar, desactivar o sumar nuevas. Subí tus fotos acá.
  - **Base de alimentos:** 190 alimentos con macros cada 100 g, pensada para lo que hay en Coles y Woolworths. Abajo podés buscar productos de marca en Open Food Facts (por nombre o código de barras) y sumarlos.
  - **Plantillas:** 8 planes listos (dieta + rutina) de pérdida de grasa, recomposición y volumen, para hombre y mujer.
  - **Videos de ejercicios:** ya están cargados los 31 ejercicios de las rutinas. Solo pegale a cada uno el link de tu video.

## Cómo instalarla (5 minutos)

1. Abrí el archivo [`supabase/02-generador.sql`](supabase/02-generador.sql), copiá **todo** (es largo, está bien).
2. En Supabase > **SQL Editor** > **+** > **Create a new snippet**, pegalo y tocá **Run**. Tiene que decir "Success".
3. Listo. Recargá el panel.

> Los clientes que ya tenían un plan armado no ven el formulario. Si querés que lo hagan, entrá a su ficha y tocá "Pedirle que complete el formulario de nuevo".

## Importante

- Los valores de los alimentos son aproximados (cada 100 g). Revisá las etiquetas de los productos que más usás.
- El generador es un punto de partida: revisá cada plan nuevo desde el panel antes de dar el OK.
- La calculadora no reemplaza una evaluación médica. Si un cliente tiene alguna condición de salud (diabetes, embarazo, trastorno alimentario, etc.), armale el plan vos o derivalo.
