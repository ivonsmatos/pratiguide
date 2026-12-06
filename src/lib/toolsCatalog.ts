import type { Locale } from './site'

export const TOOLS_CATALOG: Array<{
  slug: string
  type: 'calculator' | 'comparator' | 'checklist'
  name: Record<Locale, string>
  summary: Record<Locale, string>
  directAnswer: Record<Locale, string>
  relatedSlug: string
  relatedLabel: Record<Locale, string>
}> = [
  {
    slug: 'calculadora-nas-raid',
    type: 'calculator',
    name: {
      pt: 'Calculadora de NAS e RAID',
      en: 'NAS and RAID Capacity Calculator',
      es: 'Calculadora de NAS y RAID',
    },
    summary: {
      pt: 'Calcule capacidade útil em TB e TiB, espaço usado por paridade e tolerância a falhas antes de comprar discos.',
      en: 'Estimate usable storage in TB and TiB, parity overhead, and drive fault tolerance before buying disks.',
      es: 'Calcula la capacidad útil en TB y TiB, espacio de paridad y tolerancia a fallos antes de comprar discos.',
    },
    directAnswer: {
      pt: 'A calculadora de NAS e RAID estima a capacidade útil real do seu conjunto a partir da quantidade de discos, tamanho em TB e nível escolhido (RAID 0, 1, 5, 6 ou 10). Use o resultado para comparar redundância e custo antes da compra, lembrando que RAID não substitui backup externo.',
      en: 'The NAS and RAID calculator estimates usable array capacity from drive count, disk size in TB, and RAID level (0, 1, 5, 6, or 10). Compare redundancy and space overhead before buying drives, and remember that RAID never replaces external backups.',
      es: 'La calculadora de NAS y RAID estima la capacidad útil real según la cantidad de discos, tamaño en TB y nivel elegido (RAID 0, 1, 5, 6 o 10). Compara redundancia y espacio antes de comprar, recordando que RAID nunca reemplaza una copia externa.',
    },
    relatedSlug: 'raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade',
    relatedLabel: {
      pt: 'Ler o guia completo: RAID 0, 1, 5, 6 e 10 explicado',
      en: 'Read the full guide: RAID 0, 1, 5, 6, and 10 explained',
      es: 'Leer la guía completa: RAID 0, 1, 5, 6 y 10 explicado',
    },
  },
  {
    slug: 'comparador-zigbee',
    type: 'comparator',
    name: {
      pt: 'Comparador Zigbee, Thread e Matter',
      en: 'Zigbee, Thread, and Matter Comparator',
      es: 'Comparador Zigbee, Thread y Matter',
    },
    summary: {
      pt: 'Filtre coordenadores, sensores, interruptores e tomadas locais por alimentação, protocolo e suporte sem nuvem.',
      en: 'Filter local coordinators, sensors, switches, and smart plugs by power source, protocol, and cloud-free support.',
      es: 'Filtra coordinadores, sensores, interruptores y enchufes locales por alimentación, protocolo y soporte sin nube.',
    },
    directAnswer: {
      pt: 'O comparador Zigbee, Thread e Matter ajuda a filtrar dispositivos locais por função, alimentação e integração com Home Assistant. Dispositivos ligados na rede elétrica com fio neutro costumam fortalecer a malha mesh, enquanto sensores a bateria atuam como dispositivos finais.',
      en: 'The Zigbee, Thread, and Matter comparator filters local smart home devices by type, power source, and Home Assistant integration. Mains-powered devices with neutral wire generally act as mesh routers, while battery sensors act as end devices.',
      es: 'El comparador Zigbee, Thread y Matter filtra dispositivos locales por función, alimentación e integración con Home Assistant. Los equipos conectados a corriente con neutro suelen reforzar la malla mesh, mientras los sensores a batería operan como nodos finales.',
    },
    relatedSlug: 'automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet',
    relatedLabel: {
      pt: 'Ler o guia pilar: Automação sem nuvem passo a passo',
      en: 'Read the pillar guide: Cloud-free local automation',
      es: 'Leer la guía pilar: Automatización sin nube paso a paso',
    },
  },
  {
    slug: 'checklist-seguranca-homelab',
    type: 'checklist',
    name: {
      pt: 'Gerador de Checklist de Segurança',
      en: 'Homelab Security Checklist Generator',
      es: 'Generador de Checklist de Seguridad',
    },
    summary: {
      pt: 'Monte e imprima em PDF o checklist de rede, senhas, VPN, atualizações e backup testado conforme o perfil da sua casa.',
      en: 'Build and print a personalized PDF checklist for network segmentation, passwords, VPN, updates, and tested backups.',
      es: 'Genera e imprime en PDF un checklist personalizado de red, contraseñas, VPN, actualizaciones y copias probadas.',
    },
    directAnswer: {
      pt: 'O gerador de checklist de segurança monta uma lista prática e imprimível para o seu nível de homelab: iniciante, casa conectada ou avançado. Marque cada etapa concluída sobre senhas, autenticação em duas etapas, VPN e testes reais de restauração de backup antes de expor novos serviços.',
      en: 'The security checklist generator builds a printable action list tailored to your setup: beginner, connected home, or advanced lab. Check off passwords, 2FA, VPN access, and verified backup restores before adding or exposing services.',
      es: 'El generador de checklist de seguridad crea una lista imprimible según tu entorno: principiante, hogar conectado o laboratorio avanzado. Marca cada paso de contraseñas, 2FA, VPN y pruebas reales de restauración antes de añadir servicios.',
    },
    relatedSlug: 'o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem',
    relatedLabel: {
      pt: 'Ler o guia pilar: O que é homelab e como começar do zero',
      en: 'Read the pillar guide: What is a homelab and how to start',
      es: 'Leer la guía pilar: Qué es un homelab y cómo empezar',
    },
  },
]
