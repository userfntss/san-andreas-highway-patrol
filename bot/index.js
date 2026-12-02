const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, MessageFlags } = require('discord.js');
const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID, GITHUB_TOKEN, GITHUB_REPO, GITHUB_BRANCH = 'main', ALLOWED_ROLE_IDS = '' } = process.env;
const ROLES = ALLOWED_ROLE_IDS.split(',').map(s => s.trim()).filter(Boolean);
const FILE = 'data.json';
const API = `https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE}`;
const H = { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'sahp-bot' };

// Deben coincidir con los "id" de "secciones" en data.json
const SECCIONES = [
  { name: 'Manual SAHP', value: 'manual' },
  { name: 'Normativa del servidor', value: 'servidor' },
  { name: 'Normativa de facciones legales', value: 'facciones' },
  { name: 'Otros', value: 'otros' },
];

const commands = [
  new SlashCommandBuilder().setName('añadir').setDescription('Añade una entrada a la web de la SAHP')
    .addStringOption(o => o.setName('seccion').setDescription('Sección').setRequired(true).addChoices(...SECCIONES))
    .addStringOption(o => o.setName('titulo').setDescription('Título').setRequired(true).setMaxLength(100))
    .addStringOption(o => o.setName('contenido').setDescription('Texto (usa \\n para saltos de línea)').setRequired(true).setMaxLength(4000)),
  new SlashCommandBuilder().setName('borrar').setDescription('Borra una entrada de la web por su ID')
    .addStringOption(o => o.setName('id').setDescription('ID de la entrada').setRequired(true)),
].map(c => c.toJSON());

async function leer() {
  const r = await fetch(`${API}?ref=${GITHUB_BRANCH}`, { headers: H });
  if (!r.ok) throw new Error(`GitHub leer: ${r.status}`);
  const j = await r.json();
  return { sha: j.sha, data: JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')) };
}

async function guardar(data, sha, mensaje) {
  const r = await fetch(API, {
    method: 'PUT', headers: H,
    body: JSON.stringify({ message: mensaje, branch: GITHUB_BRANCH, sha, content: Buffer.from(JSON.stringify(data, null, 2)).toString('base64') }),
  });
  if (!r.ok) throw new Error(`GitHub guardar: ${r.status}`);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', async () => {
  await new REST().setToken(DISCORD_TOKEN).put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
  console.log(`Bot listo como ${client.user.tag}`);
});

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  if (!i.member.roles.cache.some(r => ROLES.includes(r.id))) {
    return i.reply({ content: 'No tienes permiso para usar este comando.', flags: MessageFlags.Ephemeral });
  }
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  try {
    const { data, sha } = await leer();
    if (i.commandName === 'añadir') {
      const titulo = i.options.getString('titulo');
      const id = Date.now().toString(36);
      data.entradas.push({
        id, seccion: i.options.getString('seccion'), titulo,
        contenido: i.options.getString('contenido').replace(/\\n/g, '\n'),
        fecha: new Date().toISOString().slice(0, 10),
      });
      await guardar(data, sha, `Añadir "${titulo}" (por ${i.user.tag})`);
      await i.editReply(`Añadido: **${titulo}** (ID \`${id}\`). La web se actualiza en 1-2 minutos.`);
    } else {
      const id = i.options.getString('id');
      const antes = data.entradas.length;
      data.entradas = data.entradas.filter(e => e.id !== id);
      if (data.entradas.length === antes) return i.editReply('No existe una entrada con ese ID.');
      await guardar(data, sha, `Borrar ${id} (por ${i.user.tag})`);
      await i.editReply(`Entrada \`${id}\` borrada.`);
    }
  } catch (e) {
    console.error(e);
    await i.editReply('Error al actualizar la web. Revisa la consola del bot.');
  }
});

client.login(DISCORD_TOKEN);
