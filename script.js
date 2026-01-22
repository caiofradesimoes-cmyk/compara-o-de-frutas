/**
 * ======================================================
 * CONFIGURAÇÕES GERAIS
 * ======================================================
 */
const IMAGE_SIZE = 64; // Downsampling para 64x64

/**
 * ======================================================
 * ELEMENTOS DO DOM
 * ======================================================
 */
const inputFrutaTeste = document.getElementById("input-fruta-teste");
const inputFrutasBanco = document.getElementById("input-frutas-banco");
const btnAnalisar = document.getElementById("btn-analisar");

const canvasTeste = document.getElementById("canvas-fruta-teste");
const ctxTeste = canvasTeste.getContext("2d");

const listaFrutas = document.getElementById("lista-frutas");
const resultadoTexto = document.getElementById("resultado-texto");

const canvasVencedor = document.getElementById("canvas-fruta-vencedora");
const ctxVencedor = canvasVencedor.getContext("2d");

/**
 * ======================================================
 * ESTADO DA APLICAÇÃO
 * ======================================================
 */
let matrizFrutaTeste = null;

/**
 * Banco de frutas:
 * cada item = { matriz: number[][], canvas: HTMLCanvasElement }
 */
let bancoFrutas = [];

/**
 * ======================================================
 * FUNÇÕES UTILITÁRIAS
 * ======================================================
 */

/**
 * Cria um canvas redimensionado a partir de um arquivo de imagem
 */
function criarCanvasRedimensionado(file) {
  return new Promise((resolve) => {
    const img = new Image();
    const reader = new FileReader();

    reader.onload = () => (img.src = reader.result);

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = IMAGE_SIZE;
      canvas.height = IMAGE_SIZE;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, IMAGE_SIZE, IMAGE_SIZE);

      resolve(canvas);
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Converte um canvas em uma matriz (escala de cinza)
 */
function canvasParaMatriz(canvas) {
  const ctx = canvas.getContext("2d");
  const imageData = ctx.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE);
  const data = imageData.data;

  const matriz = [];

  for (let i = 0; i < IMAGE_SIZE; i++) {
    const linha = [];
    for (let j = 0; j < IMAGE_SIZE; j++) {
      const index = (i * IMAGE_SIZE + j) * 4;

      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];

      // Escala de cinza
      const intensidade = (r + g + b) / 3;
      linha.push(intensidade);
    }
    matriz.push(linha);
  }

  return matriz;
}

/**
 * Produto Interno do Traço:
 * <A, B> = tr(AᵀB)
 */
function produtoInternoDoTraco(A, B) {
  let soma = 0;

  for (let i = 0; i < IMAGE_SIZE; i++) {
    for (let j = 0; j < IMAGE_SIZE; j++) {
      soma += A[i][j] * B[i][j];
    }
  }

  return soma;
}

/**
 * Norma induzida pelo produto interno matricial
 */
function normaMatriz(A) {
  return Math.sqrt(produtoInternoDoTraco(A, A));
}

/**
 * Similaridade cosseno no espaço matricial
 */
function similaridadeMatricial(A, B) {
  const numerador = produtoInternoDoTraco(A, B);
  const denominador = normaMatriz(A) * normaMatriz(B);

  if (denominador === 0) return 0;

  return numerador / denominador;
}

/**
 * ======================================================
 * EVENTOS
 * ======================================================
 */

/**
 * Upload da fruta para análise
 */
inputFrutaTeste.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const canvas = await criarCanvasRedimensionado(file);

  canvasTeste.width = IMAGE_SIZE;
  canvasTeste.height = IMAGE_SIZE;
  ctxTeste.drawImage(canvas, 0, 0);

  matrizFrutaTeste = canvasParaMatriz(canvas);
});

/**
 * Upload do banco de frutas
 */
inputFrutasBanco.addEventListener("change", async (event) => {
  const files = Array.from(event.target.files);

  listaFrutas.innerHTML = "";
  bancoFrutas = [];

  for (const file of files) {
    const canvas = await criarCanvasRedimensionado(file);
    const matriz = canvasParaMatriz(canvas);

    listaFrutas.appendChild(canvas);
    bancoFrutas.push({ matriz, canvas });
  }
});

/**
 * Análise de maturação
 */
btnAnalisar.addEventListener("click", () => {
  if (!matrizFrutaTeste || bancoFrutas.length === 0) {
    alert("Envie a fruta para análise e pelo menos uma fruta de referência.");
    return;
  }

  let maiorSimilaridade = -Infinity;
  let frutaVencedora = null;

  bancoFrutas.forEach((fruta) => {
    const score = similaridadeMatricial(
      matrizFrutaTeste,
      fruta.matriz
    );

    if (score > maiorSimilaridade) {
      maiorSimilaridade = score;
      frutaVencedora = fruta;
    }
  });

  if (frutaVencedora) {
    resultadoTexto.innerHTML = `
      Fruta mais semelhante (interpretada como madura).<br>
      Similaridade matricial: <strong>${maiorSimilaridade.toFixed(4)}</strong>
    `;

    canvasVencedor.width = IMAGE_SIZE;
    canvasVencedor.height = IMAGE_SIZE;
    ctxVencedor.drawImage(frutaVencedora.canvas, 0, 0);
  }
});

