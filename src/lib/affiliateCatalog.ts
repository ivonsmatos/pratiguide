import type { Payload } from 'payload'
import type {
  AffiliateLinkSource,
  AffiliateMarket,
  AffiliateProduct,
  AffiliateProductCategory,
  AffiliateRecommendationCriteria,
  AffiliateRecommendationType,
  AffiliateValidationStatus,
} from './affiliates'

/**
 * Intelligent Phase 1 Catalog (Mode 1 without API).
 * Covers all 7 strategic clusters:
 * 1. HomeLab & Servers
 * 2. NAS & Storage
 * 3. Networking
 * 4. Raspberry Pi
 * 5. Power & Energy
 * 6. Local Smart Home
 * 7. Development & Technology
 *
 * Policy compliance:
 * - Zero scraping, zero invented prices, discounts, ratings, or copied Amazon images.
 * - Items with validationStatus='validated' are immediately eligible for public rendering.
 * - Items with validationStatus='pending_validation' are stored as proposals for one-time admin validation.
 */
export const DEFAULT_AFFILIATE_CATALOG: AffiliateProduct[] = [
  // --- CLUSTER 1 & 2: NAS & STORAGE ---
  {
    id: 'nas-hdd-cmr',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Discos rígidos NAS CMR (4 TB / 8 TB)',
      en: 'CMR NAS Hard Drives (4 TB / 8 TB)',
      es: 'Discos duros NAS CMR (4 TB / 8 TB)',
    },
    category: 'nas_hdd',
    name: {
      pt: 'HDs CMR para NAS (WD Red Plus / Seagate IronWolf)',
      en: 'CMR NAS Hard Drives (WD Red Plus / Seagate IronWolf)',
      es: 'Discos Duros CMR para NAS (WD Red Plus / Seagate IronWolf)',
    },
    description: {
      pt: 'Discos rígidos mecânicos com gravação CMR projetados para operação contínua 24/7 em gabinetes multi-baia.',
      en: 'Mechanical hard drives using CMR recording designed for 24/7 multi-bay NAS workloads.',
      es: 'Discos duros mecánicos con grabación CMR diseñados para operación continua 24/7 en gabinetes NAS.',
    },
    technicalJustification: {
      pt: 'Evita quedas de desempenho e falhas de rebuild comuns em discos SMR durante reconstruções RAID 1, 5, 6 ou 10.',
      en: 'Prevents rebuild stalls and timeouts common with SMR drives during RAID 1, 5, 6, or 10 recovery.',
      es: 'Evita bloqueos y errores de reconstrucción frecuentes en discos SMR durante recuperaciones RAID.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=HD+NAS+CMR+WD+Red+Plus+IronWolf',
      US: 'https://www.amazon.com/s?k=WD+Red+Plus+Seagate+IronWolf+NAS+CMR+HDD',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['nas-raid'],
    relatedCategories: ['homelab-self-hosting-nas'],
    relatedArticleSlugs: [
      'nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar',
      'raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade',
    ],
    keywords: ['nas', 'raid', 'cmr', 'ironwolf', 'wd red', 'disco', 'armazenamento', 'hdd'],
    criteria: { minDrives: 2 },
    active: true,
    priority: 10,
    updatedAt: '2027-01-01',
  },
  {
    id: 'nas-enclosure-2bay',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Servidores NAS de 2 baias',
      en: '2-Bay Diskless NAS Servers',
      es: 'Servidores NAS de 2 bahías',
    },
    category: 'nas_enclosure',
    name: {
      pt: 'Servidor NAS de 2 Baias (Synology / UGREEN / QNAP)',
      en: '2-Bay Diskless NAS Enclosure (Synology / UGREEN / QNAP)',
      es: 'Servidor NAS de 2 Bahías (Synology / UGREEN / QNAP)',
    },
    description: {
      pt: 'Gabinete NAS compacto de 2 baias ideal para espelhamento RAID 1 em casa ou escritório pequeno.',
      en: 'Compact 2-bay diskless NAS chassis suited for RAID 1 mirroring in home or small office setups.',
      es: 'Chasis NAS compacto de 2 bahías ideal para espejo RAID 1 en hogar o pequeña oficina.',
    },
    technicalJustification: {
      pt: 'Dimensionado para arranjos de 2 discos com baixo consumo elétrico e gestão simplificada de snapshots.',
      en: 'Right-sized for 2-drive mirrored arrays with low idle power draw and straightforward snapshot management.',
      es: 'Dimensionado para arreglos de 2 discos con bajo consumo eléctrico y gestión simple de snapshots.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=NAS+2+baias+Synology+QNAP+UGREEN',
      US: 'https://www.amazon.com/s?k=2+bay+NAS+enclosure+Synology+UGREEN',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['nas-raid'],
    relatedCategories: ['homelab-self-hosting-nas'],
    keywords: ['nas', '2 baias', '2 bay', 'synology', 'ugreen', 'raid 1'],
    criteria: { minDrives: 1, maxDrives: 2 },
    active: true,
    priority: 20,
    updatedAt: '2027-01-01',
  },
  {
    id: 'nas-enclosure-4bay',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Servidores NAS de 4 baias',
      en: '4-Bay Diskless NAS Servers',
      es: 'Servidores NAS de 4 bahías',
    },
    category: 'nas_enclosure',
    name: {
      pt: 'Servidor NAS de 4 Baias (Synology / UGREEN / QNAP)',
      en: '4-Bay Diskless NAS Enclosure (Synology / UGREEN / QNAP)',
      es: 'Servidor NAS de 4 Bahías (Synology / UGREEN / QNAP)',
    },
    description: {
      pt: 'Gabinete NAS de 4 baias preparado para RAID 5, RAID 6 ou RAID 10 com margem de expansão.',
      en: '4-bay diskless NAS chassis built for RAID 5, RAID 6, or RAID 10 with room to expand.',
      es: 'Chasis NAS de 4 bahías preparado para RAID 5, RAID 6 o RAID 10 con margen de expansión.',
    },
    technicalJustification: {
      pt: 'Acomoda 3 ou mais discos com refrigeração dedicada e permite tolerância a falhas com paridade.',
      en: 'Accommodates 3 or more drives with active cooling and enables parity-based fault tolerance.',
      es: 'Aloja 3 o más discos con ventilación dedicada y permite tolerancia a fallos con paridad.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=NAS+4+baias+Synology+QNAP+UGREEN',
      US: 'https://www.amazon.com/s?k=4+bay+NAS+enclosure+Synology+UGREEN',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['nas-raid'],
    relatedCategories: ['homelab-self-hosting-nas'],
    keywords: ['nas', '4 baias', '4 bay', 'raid 5', 'raid 6', 'raid 10', 'synology'],
    criteria: { minDrives: 3, maxDrives: 8 },
    active: true,
    priority: 20,
    updatedAt: '2027-01-01',
  },
  {
    id: 'nas-ssd-nvme',
    recommendationType: 'search',
    searchTerm: {
      pt: 'SSDs NVMe de 1 TB para NAS e HomeLab',
      en: '1 TB NVMe SSDs for NAS and HomeLab',
      es: 'SSDs NVMe de 1 TB para NAS y HomeLab',
    },
    category: 'ssd_nvme',
    name: {
      pt: 'SSD NVMe M.2 para Cache NAS e Containers Docker',
      en: 'M.2 NVMe SSD for NAS Cache and Docker Containers',
      es: 'SSD NVMe M.2 para Caché NAS y Contenedores Docker',
    },
    description: {
      pt: 'SSD NVMe voltado a alto TBW para acelerar bancos de dados, miniaturas de fotos e serviços em container.',
      en: 'High-endurance NVMe SSD for accelerating metadata, photo libraries, and containerized apps.',
      es: 'SSD NVMe de alta resistencia para acelerar metadatos, bibliotecas de fotos y contenedores.',
    },
    technicalJustification: {
      pt: 'Separa leituras aleatórias de aplicativos dos discos mecânicos do arranjo RAID, reduzindo ruído e latência.',
      en: 'Offloads random I/O from mechanical RAID arrays, lowering latency and disk wear.',
      es: 'Descarga lecturas aleatorias de los discos mecánicos del RAID, reduciendo latencia y desgaste.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=SSD+NVMe+1TB+NAS+WD+Red+SN700',
      US: 'https://www.amazon.com/s?k=1TB+NVMe+NAS+SSD+WD+Red+SN700',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['nas-raid'],
    relatedCategories: ['homelab-self-hosting-nas'],
    keywords: ['nvme', 'ssd', 'm.2', 'cache', 'docker', 'proxmox'],
    criteria: { minDrives: 3, minSizeTB: 4 },
    active: true,
    priority: 50,
    updatedAt: '2027-01-01',
  },
  {
    id: 'nas-backup-external',
    recommendationType: 'search',
    searchTerm: {
      pt: 'HDs externos USB para Backup 3-2-1',
      en: 'External USB Hard Drives for 3-2-1 Backup',
      es: 'Discos externos USB para Backup 3-2-1',
    },
    category: 'backup_drive',
    name: {
      pt: 'HD Externo USB de Alta Capacidade para Backup 3-2-1',
      en: 'High-Capacity External USB Hard Drive for 3-2-1 Backup',
      es: 'Disco Duro Externo USB de Alta Capacidad para Backup 3-2-1',
    },
    description: {
      pt: 'Unidade externa desconectável para manter uma cópia independente fora do arranjo RAID.',
      en: 'Detachable external storage drive to keep an independent backup copy outside the RAID array.',
      es: 'Unidad externa desconectable para mantener una copia independiente fuera del arreglo RAID.',
    },
    technicalJustification: {
      pt: 'RAID não substitui backup: uma cópia externa protege contra exclusão acidental, falhas de controladora e ransomware.',
      en: 'RAID is not a backup: an offline external copy protects against accidental deletion and ransomware.',
      es: 'RAID no sustituye al respaldo: una copia externa protege frente a borrado accidental y ransomware.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=HD+externo+USB+4TB+8TB+WD+Elements+Seagate',
      US: 'https://www.amazon.com/s?k=external+USB+hard+drive+8TB+WD+Elements+Seagate',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['nas-raid', 'backup-321'],
    relatedCategories: ['homelab-self-hosting-nas'],
    relatedArticleSlugs: ['backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez'],
    keywords: ['backup', '3-2-1', 'hd externo', 'external drive', 'copia'],
    criteria: { minDrives: 2 },
    active: true,
    priority: 40,
    updatedAt: '2027-01-01',
  },
  {
    id: 'nas-raid-hba-controller',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Controladoras HBA / SATA PCIe para TrueNAS',
      en: 'PCIe HBA / SATA Controllers for TrueNAS',
      es: 'Controladoras HBA / SATA PCIe para TrueNAS',
    },
    category: 'raid_controller',
    name: {
      pt: 'Placa Controladora HBA / SATA PCIe para NAS DIY',
      en: 'PCIe HBA / SATA Controller Card for DIY NAS Builds',
      es: 'Tarjeta Controladora HBA / SATA PCIe para NAS DIY',
    },
    description: {
      pt: 'Controladora de expansão em modo HBA/IT para conectar mais discos em servidores TrueNAS ou Linux.',
      en: 'HBA/IT-mode expansion card for connecting additional drives on TrueNAS or Linux DIY servers.',
      es: 'Controladora de expansión en modo HBA/IT para conectar más discos en servidores TrueNAS o Linux.',
    },
    technicalJustification: {
      pt: 'Recomendada em projetos DIY com 6 ou mais discos onde a placa-mãe não possui portas SATA suficientes.',
      en: 'Useful for DIY builds with 6 or more drives when the motherboard lacks native SATA ports.',
      es: 'Útil en proyectos DIY con 6 o más discos cuando la placa base no tiene suficientes puertos SATA.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=placa+controladora+HBA+LSI+SATA+PCIe+TrueNAS',
      US: 'https://www.amazon.com/s?k=LSI+HBA+IT+mode+PCIe+SATA+controller+TrueNAS',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['nas-raid'],
    keywords: ['hba', 'controladora', 'truenas', 'sata', 'zfs', 'raid'],
    criteria: { minDrives: 6 },
    active: true,
    priority: 70,
    updatedAt: '2027-01-01',
  },

  // --- CLUSTER 1: HOMELAB & SERVERS ---
  {
    id: 'homelab-mini-pc',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Mini PCs para HomeLab (Intel N100 / 16 GB)',
      en: 'Mini PCs for HomeLab (Intel N100 / 16 GB)',
      es: 'Mini PCs para HomeLab (Intel N100 / 16 GB)',
    },
    category: 'mini_pc',
    name: {
      pt: 'Mini PC de Baixo Consumo para HomeLab e Proxmox',
      en: 'Low-Power Mini PC for HomeLab and Proxmox',
      es: 'Mini PC de Bajo Consumo para HomeLab y Proxmox',
    },
    description: {
      pt: 'Computador compacto silencioso ideal para rodar Docker, Home Assistant, Pi-hole e serviços 24/7.',
      en: 'Quiet, low-wattage mini PC suited for Docker, Home Assistant, Pi-hole, and 24/7 services.',
      es: 'Mini PC silencioso y eficiente ideal para Docker, Home Assistant, Pi-hole y servicios 24/7.',
    },
    technicalJustification: {
      pt: 'Consome uma fração da energia de desktops antigos mantendo suporte a virtualização e SSD NVMe.',
      en: 'Draws a fraction of the power of legacy desktops while supporting hardware virtualization and NVMe.',
      es: 'Consume una fracción de la energía de PCs antiguos manteniendo virtualización y SSD NVMe.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=Mini+PC+Intel+N100+16GB+RAM+SSD',
      US: 'https://www.amazon.com/s?k=Intel+N100+Mini+PC+16GB+RAM+homelab',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['homelab-power'],
    relatedCategories: ['homelab-self-hosting-nas'],
    relatedArticleSlugs: ['mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa'],
    keywords: ['mini pc', 'homelab', 'proxmox', 'docker', 'n100', 'servidor'],
    active: true,
    priority: 25,
    updatedAt: '2027-01-01',
  },

  // --- CLUSTER 3: NETWORKING ---
  {
    id: 'nas-switch-25gbe',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Switches 2.5 GbE e Gigabit para HomeLab',
      en: '2.5 GbE & Gigabit Switches for HomeLab',
      es: 'Switches 2.5 GbE y Gigabit para HomeLab',
    },
    category: 'networking',
    name: {
      pt: 'Switch de Rede 2.5GbE Não Gerenciável para HomeLab',
      en: 'Unmanaged 2.5GbE Network Switch for NAS and HomeLab',
      es: 'Switch de Red 2.5GbE para NAS y HomeLab',
    },
    description: {
      pt: 'Switch multi-gigabit compacto para eliminar o gargalo de 1 Gbps em transferências grandes ao NAS.',
      en: 'Compact multi-gigabit switch to remove the 1 Gbps bottleneck on large NAS file transfers.',
      es: 'Switch multi-gigabit compacto para eliminar el cuello de botella de 1 Gbps en transferencias al NAS.',
    },
    technicalJustification: {
      pt: 'Arranjos RAID 5, 6 e 10 com 4+ discos superam 115 MB/s; uma rede 2.5GbE aproveita melhor o volume.',
      en: '4+ drive RAID 5, 6, and 10 arrays easily saturate 1 Gbps Ethernet; 2.5GbE unlocks real throughput.',
      es: 'Arreglos RAID 5, 6 y 10 con 4+ discos saturan 1 Gbps; 2.5GbE aprovecha mejor el rendimiento.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=switch+2.5GbE+5+portas+TP-Link+Trendnet',
      US: 'https://www.amazon.com/s?k=2.5GbE+network+switch+5+port+unmanaged',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['nas-raid'],
    relatedCategories: ['homelab-self-hosting-nas'],
    keywords: ['switch', '2.5gbe', 'gigabit', 'ethernet', 'rede', 'wireguard', 'poe'],
    criteria: { minDrives: 4 },
    active: true,
    priority: 60,
    updatedAt: '2027-01-01',
  },
  {
    id: 'cat-networking-amazon',
    recommendationType: 'category',
    category: 'networking',
    name: {
      pt: 'Categoria: Roteadores, Switches e Redes na Amazon',
      en: 'Category: Routers, Switches & Networking on Amazon',
      es: 'Categoría: Routers, Switches y Redes en Amazon',
    },
    description: {
      pt: 'Explore roteadores, switches Gigabit/PoE, access points e cabos de rede oficiais.',
      en: 'Explore routers, Gigabit/PoE switches, access points, and Ethernet cabling.',
      es: 'Explora routers, switches Gigabit/PoE, puntos de acceso y cables Ethernet.',
    },
    technicalJustification: {
      pt: 'Útil para comparar opções de infraestrutura de rede local com suporte a VLAN, PoE ou Wi-Fi 6/7.',
      en: 'Helpful for comparing local networking infrastructure with VLAN, PoE, or Wi-Fi 6/7 support.',
      es: 'Útil para comparar opciones de red local con soporte VLAN, PoE o Wi-Fi 6/7.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?i=computers&rh=n%3A16364756011',
      US: 'https://www.amazon.com/s?i=computers&rh=n%3A172504',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedCategories: ['homelab-self-hosting-nas'],
    keywords: ['roteador', 'router', 'wifi', 'wi-fi', 'access point', 'switch', 'poe', 'vlan'],
    active: true,
    priority: 65,
    updatedAt: '2027-01-01',
  },

  // --- CLUSTER 4: RASPBERRY PI ---
  {
    id: 'raspberry-pi-kit',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Kits Raspberry Pi (placa, fonte e gabinete)',
      en: 'Raspberry Pi Kits (board, power supply & case)',
      es: 'Kits Raspberry Pi (placa, fuente y carcasa)',
    },
    category: 'raspberry_pi',
    name: {
      pt: 'Kit Raspberry Pi com Fonte Oficial e Gabinete',
      en: 'Raspberry Pi Kit with Official Power Supply & Case',
      es: 'Kit Raspberry Pi con Fuente Oficial y Carcasa',
    },
    description: {
      pt: 'Placa SBC compacta com alimentação estável e dissipação para Home Assistant, Pi-hole e servidores leves.',
      en: 'Compact SBC kit with stable power and cooling for Home Assistant, Pi-hole, and light services.',
      es: 'Placa SBC compacta con fuente estable y disipación para Home Assistant, Pi-hole y servicios ligeros.',
    },
    technicalJustification: {
      pt: 'Fontes subdimensionadas causam travamentos e corrupção de cartão microSD em projetos 24/7.',
      en: 'Underpowered supplies cause throttling and microSD corruption on 24/7 deployments.',
      es: 'Fuentes insuficientes provocan bloqueos y corrupción de tarjetas microSD en uso 24/7.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=Kit+Raspberry+Pi+4+5+fonte+gabinete',
      US: 'https://www.amazon.com/s?k=Raspberry+Pi+5+kit+power+supply+case',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedCategories: ['homelab-self-hosting-nas', 'automacao-residencial-local-sem-nuvem'],
    relatedArticleSlugs: ['home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos'],
    keywords: ['raspberry pi', 'rpi', 'home assistant', 'microsd', 'sbc', 'pi-hole'],
    active: true,
    priority: 35,
    updatedAt: '2027-01-01',
  },

  // --- CLUSTER 5: POWER & ENERGY ---
  {
    id: 'nas-ups-nobreak',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Nobreaks (UPS) para NAS e servidores domésticos',
      en: 'UPS Battery Backups for NAS and Home Servers',
      es: 'SAI / UPS para NAS y servidores domésticos',
    },
    category: 'ups',
    name: {
      pt: 'Nobreak (UPS) com USB para NAS e HomeLab',
      en: 'UPS Battery Backup with USB Monitoring for NAS',
      es: 'SAI / UPS con USB para proteger NAS y HomeLab',
    },
    description: {
      pt: 'Fonte ininterrupta com comunicação USB para desligamento seguro automático do NAS em quedas de energia.',
      en: 'Uninterruptible power supply with USB signaling for automated graceful NAS shutdowns during outages.',
      es: 'Sistema de alimentación ininterrumpida con USB para apagado seguro automático del NAS ante cortes.',
    },
    technicalJustification: {
      pt: 'Reduz o risco de corrupção de paridade e perda de dados em cache durante quedas súbitas de energia.',
      en: 'Reduces the risk of parity corruption and dirty cache writes during sudden power outages.',
      es: 'Reduce el riesgo de corrupción de paridad y pérdida de datos en caché durante cortes bruscos.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=nobreak+senoidal+USB+APC+Intelbras',
      US: 'https://www.amazon.com/s?k=APC+CyberPower+UPS+battery+backup+USB+NAS',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['nas-raid', 'ups-sizing'],
    relatedCategories: ['homelab-self-hosting-nas'],
    keywords: ['nobreak', 'ups', 'senoidal', 'queda de energia', 'bateria', 'va'],
    criteria: { minDrives: 2 },
    active: true,
    priority: 30,
    updatedAt: '2027-01-01',
  },
  {
    id: 'energy-wattmeter',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Medidores de consumo elétrico (wattímetros de tomada)',
      en: 'Plug-in Power Meter / Wattmeters',
      es: 'Medidores de consumo eléctrico (vatímetros)',
    },
    category: 'power_energy',
    name: {
      pt: 'Medidor de Consumo Elétrico (Wattímetro de Tomada)',
      en: 'Plug-in Energy Monitor / Wattmeter',
      es: 'Medidor de Consumo Eléctrico (Vatímetro de Enchufe)',
    },
    description: {
      pt: 'Mede potência instantânea em Watts e consumo acumulado em kWh de servidores, NAS e eletrodomésticos.',
      en: 'Measures real-time wattage and cumulative kWh consumption for servers, NAS, and appliances.',
      es: 'Mide potencia instantánea en vatios y consumo acumulado en kWh de servidores y equipos.',
    },
    technicalJustification: {
      pt: 'Permite validar o custo real mensal de manter um homelab ou NAS ligado 24 horas por dia.',
      en: 'Lets you verify actual monthly electricity costs for 24/7 homelab or NAS hardware.',
      es: 'Permite comprobar el coste eléctrico mensual real de mantener un homelab encendido 24/7.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=medidor+consumo+energia+wattimetro+tomada',
      US: 'https://www.amazon.com/s?k=plug+in+power+meter+wattmeter+kWh',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['homelab-power'],
    relatedCategories: ['homelab-self-hosting-nas', 'energia-em-casa'],
    keywords: ['consumo', 'wattimetro', 'kwh', 'energia', 'tomada', 'potencia'],
    active: true,
    priority: 35,
    updatedAt: '2027-01-01',
  },

  // --- CLUSTER 6: LOCAL SMART HOME ---
  {
    id: 'smarthome-zigbee-coordinator',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Coordenadores Zigbee 3.0 USB para Home Assistant',
      en: 'Zigbee 3.0 USB Coordinators for Home Assistant',
      es: 'Coordinadores Zigbee 3.0 USB para Home Assistant',
    },
    category: 'smart_home',
    name: {
      pt: 'Coordenador Zigbee 3.0 USB (Sonoff / SMLIGHT)',
      en: 'Zigbee 3.0 USB Coordinator Dongle (Sonoff / SMLIGHT)',
      es: 'Coordinador Zigbee 3.0 USB (Sonoff / SMLIGHT)',
    },
    description: {
      pt: 'Adaptador Zigbee local compatível com Zigbee2MQTT e ZHA no Home Assistant sem depender de nuvem.',
      en: 'Local Zigbee 3.0 dongle compatible with Zigbee2MQTT and ZHA in Home Assistant with zero cloud lock-in.',
      es: 'Adaptador Zigbee local compatible con Zigbee2MQTT y ZHA en Home Assistant sin depender de la nube.',
    },
    technicalJustification: {
      pt: 'Centraliza sensores e interruptores de marcas diferentes em uma única rede mesh local estável.',
      en: 'Unifies multi-brand sensors and switches into a single reliable local mesh network.',
      es: 'Unifica sensores e interruptores de distintas marcas en una sola red mesh local estable.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=Sonoff+Zigbee+3.0+USB+Dongle+Plus',
      US: 'https://www.amazon.com/s?k=Sonoff+Zigbee+3.0+USB+Dongle+Plus+Home+Assistant',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedTools: ['zigbee-mesh'],
    relatedCategories: ['automacao-residencial-local-sem-nuvem'],
    relatedArticleSlugs: ['coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar'],
    keywords: ['zigbee', 'zigbee2mqtt', 'zha', 'home assistant', 'dongle', 'sensor', 'mesh'],
    active: true,
    priority: 15,
    updatedAt: '2027-01-01',
  },

  // --- CLUSTER 7: SECURITY & DEVELOPMENT ---
  {
    id: 'security-fido2-key',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Chaves físicas de segurança FIDO2 / Passkeys',
      en: 'FIDO2 / Passkey Hardware Security Keys',
      es: 'Llaves físicas de seguridad FIDO2 / Passkeys',
    },
    category: 'security_key',
    name: {
      pt: 'Chave Física de Segurança FIDO2 / Passkeys (YubiKey)',
      en: 'FIDO2 / Passkey Hardware Security Key (YubiKey)',
      es: 'Llave Física de Seguridad FIDO2 / Passkeys (YubiKey)',
    },
    description: {
      pt: 'Chave criptográfica USB-C / NFC para autenticação forte resistente a phishing em contas críticas.',
      en: 'USB-C / NFC cryptographic security key for phishing-resistant authentication on critical accounts.',
      es: 'Llave criptográfica USB-C / NFC para autenticación resistente al phishing en cuentas críticas.',
    },
    technicalJustification: {
      pt: 'Valida o domínio criptograficamente, bloqueando golpes de phishing mesmo quando a senha é comprometida.',
      en: 'Cryptographically binds login to the legitimate domain, blocking phishing even if a password leaks.',
      es: 'Vincula criptográficamente el inicio de sesión al dominio real, bloqueando el phishing.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=YubiKey+5C+NFC+chave+seguranca+FIDO2',
      US: 'https://www.amazon.com/s?k=YubiKey+5C+NFC+FIDO2+security+key',
    },
    linkSource: 'official_catalog',
    validationStatus: 'validated',
    validatedAt: '2027-01-01',
    availabilityConfirmed: true,
    relatedCategories: ['seguranca-digital-pratica'],
    relatedArticleSlugs: [
      'autenticacao-em-duas-etapas-app-chave-e-codigos-de-reserva-explicados',
      'passkeys-sem-misterio-o-que-sao-e-como-ativar-nas-contas-principais',
    ],
    keywords: ['yubikey', 'fido2', 'passkey', '2fa', 'phishing', 'seguranca', 'ssh'],
    active: true,
    priority: 15,
    updatedAt: '2027-01-01',
  },

  // --- PENDING VALIDATION PROPOSALS (Section 6: never published until validated) ---
  {
    id: 'proposal-dev-usbc-hub',
    recommendationType: 'search',
    searchTerm: {
      pt: 'Hubs USB-C com Ethernet Gigabit e Power Delivery',
      en: 'USB-C Hubs with Gigabit Ethernet and Power Delivery',
      es: 'Hubs USB-C con Ethernet Gigabit y Power Delivery',
    },
    category: 'dev_accessories',
    name: {
      pt: 'Hub USB-C com Ethernet Gigabit (Proposta pendente)',
      en: 'USB-C Hub with Gigabit Ethernet (Pending proposal)',
      es: 'Hub USB-C con Ethernet Gigabit (Propuesta pendiente)',
    },
    description: {
      pt: 'Proposta inicial de acessório técnico para estações de trabalho e diagnóstico de rede.',
      en: 'Initial technical accessory proposal for workstations and network troubleshooting.',
      es: 'Propuesta inicial de accesorio técnico para estaciones de trabajo y diagnóstico de red.',
    },
    technicalJustification: {
      pt: 'Facilita conexão cabeada em notebooks sem porta RJ-45 durante configuração de servidores locais.',
      en: 'Adds wired Ethernet to ultrabooks during local server and router setup.',
      es: 'Añade Ethernet cableado a portátiles durante la configuración de servidores locales.',
    },
    markets: ['BR', 'US'],
    officialUrls: {
      BR: 'https://www.amazon.com.br/s?k=hub+usb-c+ethernet+gigabit+power+delivery',
      US: 'https://www.amazon.com/s?k=usb+c+hub+gigabit+ethernet+power+delivery',
    },
    linkSource: 'official_catalog',
    validationStatus: 'pending_validation',
    validatedAt: null,
    availabilityConfirmed: true,
    relatedCategories: ['homelab-self-hosting-nas'],
    keywords: ['hub usb-c', 'adaptador ethernet', 'estacao de trabalho'],
    active: true,
    priority: 80,
    updatedAt: '2027-01-01',
  },
]

function parseCsvList(value: unknown): string[] {
  if (typeof value !== 'string' || !value.trim()) return []
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function normalizeLocalizedField(
  value: unknown,
  fallbackText: string,
): Record<'pt' | 'en' | 'es', string> {
  if (value && typeof value === 'object') {
    const rec = value as Record<string, unknown>
    const pt = typeof rec.pt === 'string' && rec.pt.trim() ? rec.pt.trim() : fallbackText
    const en = typeof rec.en === 'string' && rec.en.trim() ? rec.en.trim() : pt
    const es = typeof rec.es === 'string' && rec.es.trim() ? rec.es.trim() : pt
    return { pt, en, es }
  }
  const text = typeof value === 'string' && value.trim() ? value.trim() : fallbackText
  return { pt: text, en: text, es: text }
}

/**
 * Loads active affiliate products from Payload CMS (`affiliate-products`),
 * falling back cleanly to DEFAULT_AFFILIATE_CATALOG if the table is empty or not yet migrated.
 */
export async function loadAffiliateCatalog(payload?: Payload): Promise<AffiliateProduct[]> {
  if (!payload) return DEFAULT_AFFILIATE_CATALOG

  try {
    const res = await payload.find({
      collection: 'affiliate-products' as never,
      locale: 'all' as never,
      where: {
        active: { equals: true },
      },
      sort: 'priority',
      limit: 300,
      pagination: false,
      depth: 0,
    })

    if (!res?.docs?.length) {
      return DEFAULT_AFFILIATE_CATALOG
    }

    const mapped: AffiliateProduct[] = res.docs.map((raw) => {
      const doc = raw as Record<string, unknown>
      const markets = Array.isArray(doc.markets)
        ? (doc.markets.filter((m): m is AffiliateMarket => m === 'BR' || m === 'US'))
        : (['BR', 'US'] as AffiliateMarket[])

      const asinByMarket: Partial<Record<AffiliateMarket, string>> = {}
      if (typeof doc.asinBR === 'string' && doc.asinBR.trim()) asinByMarket.BR = doc.asinBR.trim()
      if (typeof doc.asinUS === 'string' && doc.asinUS.trim()) asinByMarket.US = doc.asinUS.trim()

      const officialUrls: Partial<Record<AffiliateMarket, string>> = {}
      if (typeof doc.officialUrlBR === 'string' && doc.officialUrlBR.trim()) {
        officialUrls.BR = doc.officialUrlBR.trim()
      }
      if (typeof doc.officialUrlUS === 'string' && doc.officialUrlUS.trim()) {
        officialUrls.US = doc.officialUrlUS.trim()
      }

      const id = String(doc.internalId ?? doc.id ?? '')

      const providerRaw = typeof doc.provider === 'string' ? doc.provider : 'amazon'
      const provider =
        providerRaw === 'aliexpress' || providerRaw === 'mercadolivre' ? providerRaw : 'amazon'

      return {
        id,
        provider,
        productKey: typeof doc.productKey === 'string' && doc.productKey.trim() ? doc.productKey.trim() : undefined,
        recommendationType:
          (doc.recommendationType as AffiliateRecommendationType) || 'search',
        searchTerm: doc.searchTerm ? normalizeLocalizedField(doc.searchTerm, '') : undefined,
        asinByMarket,
        name: normalizeLocalizedField(doc.name, id),
        category: (doc.category as AffiliateProductCategory) || 'hardware_general',
        description: normalizeLocalizedField(doc.description, ''),
        technicalJustification: normalizeLocalizedField(doc.technicalJustification, ''),
        markets: markets.length > 0 ? markets : ['BR', 'US'],
        officialUrls,
        linkSource: (doc.linkSource as AffiliateLinkSource) || 'official_catalog',
        validationStatus:
          (doc.validationStatus as AffiliateValidationStatus) || 'pending_validation',
        validatedAt: typeof doc.validatedAt === 'string' ? doc.validatedAt : null,
        imageUrl:
          typeof doc.authorizedImageUrl === 'string' && doc.authorizedImageUrl.trim()
            ? doc.authorizedImageUrl.trim()
            : null,
        availabilityConfirmed: doc.availabilityConfirmed !== false,
        relatedTools: Array.isArray(doc.relatedTools) ? doc.relatedTools.map(String) : [],
        relatedCategories: parseCsvList(doc.relatedCategoriesCsv),
        relatedArticleSlugs: parseCsvList(doc.relatedArticleSlugsCsv),
        keywords: parseCsvList(doc.keywordsCsv),
        criteria:
          doc.criteria && typeof doc.criteria === 'object'
            ? (doc.criteria as AffiliateRecommendationCriteria)
            : undefined,
        active: doc.active !== false,
        priority: typeof doc.priority === 'number' ? doc.priority : 10,
        updatedAt: typeof doc.updatedAt === 'string' ? doc.updatedAt : new Date().toISOString(),
      }
    })

    if (mapped.length === 0) return DEFAULT_AFFILIATE_CATALOG
    // Merge DB-managed offers with the built-in default catalog so new providers
    // (AliExpress, Mercado Livre) AUGMENT the Amazon catalog instead of replacing it.
    // DB entries win on id conflict.
    const byId = new Map<string, AffiliateProduct>()
    for (const item of DEFAULT_AFFILIATE_CATALOG) byId.set(item.id, item)
    for (const item of mapped) byId.set(item.id, item)
    return Array.from(byId.values())
  } catch {
    return DEFAULT_AFFILIATE_CATALOG
  }
}
