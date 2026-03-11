const canvas = document.getElementById('puzzleCanvas');
const ctx = canvas.getContext('2d');
const imageLoader = document.getElementById('imageLoader');

let uploadedImage = new Image();

// 변수로 변경된 퍼즐 행렬 (기본값 4x4)
let PUZZLE_ROWS = 4;
let PUZZLE_COLS = 4;
let pieces = [];
let pieceWidth = 0;
let pieceHeight = 0;

let selectedPiece = null;
let offsetX = 0;
let offsetY = 0;

// --- Puzzle Piece Class ---
class PuzzlePiece {
    constructor(rowIndex, colIndex) {
        this.rowIndex = rowIndex;
        this.colIndex = colIndex;
        
        this.correctX = 0;
        this.correctY = 0;
        this.currentX = 0;
        this.currentY = 0;

        this.topTab = rowIndex === 0 ? 0 : (Math.random() > 0.5 ? 1 : -1);
        this.rightTab = colIndex === PUZZLE_COLS - 1 ? 0 : (Math.random() > 0.5 ? 1 : -1);
        this.bottomTab = rowIndex === PUZZLE_ROWS - 1 ? 0 : (Math.random() > 0.5 ? 1 : -1);
        this.leftTab = colIndex === 0 ? 0 : (Math.random() > 0.5 ? 1 : -1);
    }

    // 🔥 UPGRADED: REAL Jigsaw Curve Math 🔥
    drawPath(context) {
        context.beginPath();
        context.moveTo(this.currentX, this.currentY);

        const w = pieceWidth;
        const h = pieceHeight;
        const cx = this.currentX;
        const cy = this.currentY;
        const tabSize = Math.min(w, h) * 0.25; // 튀어나오는 크기

        // Top edge
        if (this.topTab === 0) {
            context.lineTo(cx + w, cy);
        } else {
            const t = tabSize * this.topTab;
            context.lineTo(cx + w * 0.38, cy);
            // 왼쪽 목 & 머리 반쪽
            context.bezierCurveTo(cx + w * 0.38, cy - t * 0.2, cx + w * 0.30, cy - t, cx + w * 0.50, cy - t);
            // 오른쪽 머리 반쪽 & 목
            context.bezierCurveTo(cx + w * 0.70, cy - t, cx + w * 0.62, cy - t * 0.2, cx + w * 0.62, cy);
            context.lineTo(cx + w, cy);
        }

        // Right edge
        if (this.rightTab === 0) {
            context.lineTo(cx + w, cy + h);
        } else {
            const t = tabSize * this.rightTab;
            context.lineTo(cx + w, cy + h * 0.38);
            context.bezierCurveTo(cx + w + t * 0.2, cy + h * 0.38, cx + w + t, cy + h * 0.30, cx + w + t, cy + h * 0.50);
            context.bezierCurveTo(cx + w + t, cy + h * 0.70, cx + w + t * 0.2, cy + h * 0.62, cx + w, cy + h * 0.62);
            context.lineTo(cx + w, cy + h);
        }

        // Bottom edge
        if (this.bottomTab === 0) {
            context.lineTo(cx, cy + h);
        } else {
            const t = tabSize * this.bottomTab;
            context.lineTo(cx + w * 0.62, cy + h);
            context.bezierCurveTo(cx + w * 0.62, cy + h + t * 0.2, cx + w * 0.70, cy + h + t, cx + w * 0.50, cy + h + t);
            context.bezierCurveTo(cx + w * 0.30, cy + h + t, cx + w * 0.38, cy + h + t * 0.2, cx + w * 0.38, cy + h);
            context.lineTo(cx, cy + h);
        }

        // Left edge
        if (this.leftTab === 0) {
            context.lineTo(cx, cy);
        } else {
            const t = tabSize * this.leftTab;
            context.lineTo(cx, cy + h * 0.62);
            context.bezierCurveTo(cx - t * 0.2, cy + h * 0.62, cx - t, cy + h * 0.70, cx - t, cy + h * 0.50);
            context.bezierCurveTo(cx - t, cy + h * 0.30, cx - t * 0.2, cy + h * 0.38, cx, cy + h * 0.38);
            context.lineTo(cx, cy);
        }
        
        context.closePath();
    }

    draw(context, img) {
        context.save();
        this.drawPath(context);
        
        context.shadowColor = 'rgba(0, 0, 0, 0.4)';
        context.shadowBlur = 5;

        context.clip();
        context.drawImage(img, this.currentX - this.correctX, this.currentY - this.correctY, img.width, img.height);
        context.restore();

        context.save();
        this.drawPath(context);
        context.lineWidth = 1.5;
        context.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        context.stroke();
        context.restore();
    }
}

// --- Initialize, Scramble, and Draw ---
function initPuzzle() {
    pieces = [];
    pieceWidth = uploadedImage.width / PUZZLE_COLS;
    pieceHeight = uploadedImage.height / PUZZLE_ROWS;

    for (let row = 0; row < PUZZLE_ROWS; row++) {
        for (let col = 0; col < PUZZLE_COLS; col++) {
            let piece = new PuzzlePiece(row, col);
            piece.correctX = col * pieceWidth;
            piece.correctY = row * pieceHeight;
            pieces.push(piece);
        }
    }
    
    for (let row = 0; row < PUZZLE_ROWS; row++) {
        for (let col = 0; col < PUZZLE_COLS; col++) {
            let currentPiece = pieces[row * PUZZLE_COLS + col];
            if (col < PUZZLE_COLS - 1) {
                let rightPiece = pieces[row * PUZZLE_COLS + col + 1];
                rightPiece.leftTab = -currentPiece.rightTab; 
            }
            if (row < PUZZLE_ROWS - 1) {
                let bottomPiece = pieces[(row + 1) * PUZZLE_COLS + col];
                bottomPiece.topTab = -currentPiece.bottomTab; 
            }
        }
    }
}

function scramblePieces() {
    pieces.forEach(piece => {
        piece.currentX = Math.random() * (canvas.width - pieceWidth);
        piece.currentY = Math.random() * (canvas.height - pieceHeight);
    });
}

function drawAllPieces() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(piece => piece.draw(ctx, uploadedImage));
}

// --- NEW: Grid Apply Event ---
document.getElementById('btn-apply-grid').addEventListener('click', () => {
    if (!uploadedImage.src) return alert('이미지를 먼저 업로드해주세요!');
    
    // 설정창에서 입력받은 값을 업데이트
    PUZZLE_ROWS = parseInt(document.getElementById('input-rows').value);
    PUZZLE_COLS = parseInt(document.getElementById('input-cols').value);
    
    // 다시 조각내고 섞기
    initPuzzle();
    scramblePieces();
    drawAllPieces();
});

// --- Image Upload Event ---
imageLoader.addEventListener('change', (e) => {
    const reader = new FileReader();
    reader.onload = (event) => {
        uploadedImage.onload = () => {
            canvas.width = uploadedImage.width * 1.5;
            canvas.height = uploadedImage.height * 1.5;
            
            // 이미지 업로드 시 현재 설정된 행/열 값 가져오기
            PUZZLE_ROWS = parseInt(document.getElementById('input-rows').value);
            PUZZLE_COLS = parseInt(document.getElementById('input-cols').value);
            
            initPuzzle();
            scramblePieces();
            drawAllPieces();
        }
        uploadedImage.src = event.target.result;
    }
    reader.readAsDataURL(e.target.files[0]);
});

// --- Mouse Events for Dragging ---
canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    for (let i = pieces.length - 1; i >= 0; i--) {
        let piece = pieces[i];
        piece.drawPath(ctx); 
        
        if (ctx.isPointInPath(mouseX, mouseY)) {
            selectedPiece = piece;
            offsetX = mouseX - piece.currentX;
            offsetY = mouseY - piece.currentY;

            pieces.splice(i, 1);
            pieces.push(piece);
            
            drawAllPieces();
            return;
        }
    }
});

canvas.addEventListener('mousemove', (e) => {
    if (selectedPiece) {
        const rect = canvas.getBoundingClientRect();
        selectedPiece.currentX = (e.clientX - rect.left) - offsetX;
        selectedPiece.currentY = (e.clientY - rect.top) - offsetY;
        drawAllPieces();
    }
});

canvas.addEventListener('mouseup', () => { selectedPiece = null; });

// --- Button Functions ---
function downloadImage(dataUrl, filename) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

document.getElementById('btn-autocomplete').addEventListener('click', () => {
    if (pieces.length === 0) return alert('이미지를 먼저 업로드해주세요!');
    const offsetX = (canvas.width - uploadedImage.width) / 2;
    const offsetY = (canvas.height - uploadedImage.height) / 2;
    pieces.forEach(piece => {
        piece.currentX = piece.correctX + offsetX;
        piece.currentY = piece.correctY + offsetY;
    });
    drawAllPieces();
});

document.getElementById('btn-save-piece').addEventListener('click', () => {
    if (pieces.length === 0) return alert('이미지를 먼저 업로드해주세요!');
    const pieceToSave = pieces[pieces.length - 1]; 
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d');
    
    // 패딩 증가 (버섯 모양 머리가 잘리지 않도록)
    const padding = Math.max(pieceWidth, pieceHeight) * 0.4;
    offCanvas.width = pieceWidth + padding * 2;
    offCanvas.height = pieceHeight + padding * 2;

    const tempX = pieceToSave.currentX;
    const tempY = pieceToSave.currentY;
    pieceToSave.currentX = padding;
    pieceToSave.currentY = padding;
    
    pieceToSave.draw(offCtx, uploadedImage);
    
    pieceToSave.currentX = tempX;
    pieceToSave.currentY = tempY;

    downloadImage(offCanvas.toDataURL('image/png'), `puzzle-piece-${pieceToSave.rowIndex}-${pieceToSave.colIndex}.png`);
});

document.getElementById('btn-save-all-zip').addEventListener('click', () => {
    if (pieces.length === 0) return alert('이미지를 먼저 업로드해주세요!');
    if (typeof JSZip === 'undefined') return alert('JSZip library is missing!');

    const zip = new JSZip();

    pieces.forEach((piece) => {
        const offCanvas = document.createElement('canvas');
        const offCtx = offCanvas.getContext('2d');
        
        const padding = Math.max(pieceWidth, pieceHeight) * 0.4;
        offCanvas.width = pieceWidth + padding * 2;
        offCanvas.height = pieceHeight + padding * 2;

        const tempX = piece.currentX;
        const tempY = piece.currentY;
        piece.currentX = padding;
        piece.currentY = padding;
        
        piece.draw(offCtx, uploadedImage);
        
        piece.currentX = tempX;
        piece.currentY = tempY;

        const dataUrl = offCanvas.toDataURL('image/png');
        zip.file(`piece_${piece.rowIndex}_${piece.colIndex}.png`, dataUrl.split(',')[1], {base64: true});
    });

    zip.generateAsync({type:"blob"}).then((content) => {
        downloadImage(URL.createObjectURL(content), 'all-puzzle-pieces.zip');
    });
});

document.getElementById('btn-save-complete').addEventListener('click', () => {
    if (pieces.length === 0) return alert('이미지를 먼저 업로드해주세요!');
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d');
    offCanvas.width = uploadedImage.width;
    offCanvas.height = uploadedImage.height;

    pieces.forEach(piece => {
        const tempX = piece.currentX;
        const tempY = piece.currentY;
        piece.currentX = piece.correctX;
        piece.currentY = piece.correctY;
        piece.draw(offCtx, uploadedImage);
        piece.currentX = tempX;
        piece.currentY = tempY;
    });

    downloadImage(offCanvas.toDataURL('image/png'), 'completed-puzzle.png');
});

document.getElementById('btn-save-canvas').addEventListener('click', () => {
    if (pieces.length === 0) return alert('이미지를 먼저 업로드해주세요!');
    downloadImage(canvas.toDataURL('image/png'), 'current-puzzle-canvas.png');
});