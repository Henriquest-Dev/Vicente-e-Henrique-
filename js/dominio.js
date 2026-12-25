// O vocabulário da aplicação: categorias, estados, tipos de conta.

export const CATEGORIAS = {
  comida: "Alimentação",
  transporte: "Transporte",
  casa: "Casa",
  energia: "Água, luz e gás",
  comunicacao: "Crédito e internet",
  saude: "Saúde",
  escola: "Educação",
  compras: "Compras",
  lazer: "Lazer",
  outros: "Outros",
};

// Quadros: a ordem das chaves é a ordem das colunas.
export const ESTADOS_DESPESA = {
  planeada: { nome: "Planeada", feito: "planeada", vazio: "Despesas que ainda estás a pensar fazer." },
  por_pagar: { nome: "Por pagar", feito: "por pagar", vazio: "Nada por pagar." },
  paga: { nome: "Paga", feito: "paga", vazio: "O que já saiu do bolso aparece aqui." },
};

export const ESTADOS_OBJECTIVO = {
  ideia: { nome: "Um dia", vazio: "Guarda aqui as ideias sem pressa." },
  a_poupar: { nome: "A poupar", vazio: "Arrasta para aqui o que queres começar." },
  em_pausa: { nome: "Em pausa", vazio: "Nada em pausa." },
  alcancado: { nome: "Alcançado", vazio: "O primeiro objectivo cumprido fica aqui." },
};

export const ESTADOS_ACESSO = {
  pendente: { nome: "Pedidos novos", vazio: "Nenhum pedido à espera.", soSaida: true },
  activo: { nome: "Com acesso", vazio: "Arrasta um pedido para aqui para o aprovar." },
  inactivo: { nome: "Desactivados", vazio: "Nenhuma conta desactivada." },
  rejeitado: { nome: "Rejeitados", vazio: "Nenhum pedido rejeitado." },
};

export const TIPOS_CONTA = {
  mpesa: { nome: "M-Pesa", marca: "mpesa" },
  emola: { nome: "e-Mola", marca: "emola" },
  mkesh: { nome: "mKesh", marca: "mkesh" },
  bci: { nome: "BCI", marca: "bci" },
  bim: { nome: "Millennium bim", marca: "bim" },
  standard: { nome: "Standard Bank", marca: "standard" },
  absa: { nome: "Absa", marca: "absa" },
  moza: { nome: "Moza Banco", marca: "moza" },
  banco: { nome: "Outro banco", icone: "banco" },
  dinheiro: { nome: "Dinheiro em mão", icone: "nota" },
  poupanca: { nome: "Poupança", icone: "poupanca" },
};

export const ROLES = { SUPER_ADMIN: "SUPER ADMIN", USER: "USER" };
