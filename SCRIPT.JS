
        // Canvas setup
        const canvas = document.getElementById('drawingCanvas');
        const ctx = canvas.getContext('2d');
        let isDrawing = false;
        let currentTool = 'pen';
        let currentColor = '#000000';
        let currentSize = 5;
        let currentOpacity = 1;
        let startX, startY;

        // History for undo/redo
        let history = [];
        let historyStep = -1;

        // Saved sketches
        let savedSketches = JSON.parse(localStorage.getItem('savedSketches')) || [];

        // Initialize canvas
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        saveState();

        // Load saved sketches on page load
        loadSavedSketches();

        // Tool selection
        document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.tool-btn[data-tool]').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                currentTool = this.dataset.tool;
                updateCursor();
            });
        });

        // Color selection
        document.querySelectorAll('.color-option').forEach(option => {
            option.addEventListener('click', function() {
                document.querySelectorAll('.color-option').forEach(o => o.classList.remove('active'));
                this.classList.add('active');
                currentColor = this.dataset.color;
                document.getElementById('customColor').value = currentColor;
            });
        });

        // Custom color picker
        document.getElementById('customColor').addEventListener('change', function() {
            currentColor = this.value;
            document.querySelectorAll('.color-option').forEach(o => o.classList.remove('active'));
        });

        // Brush size
        document.getElementById('brushSize').addEventListener('input', function() {
            currentSize = this.value;
            updateSizePreview();
        });

        // Opacity
        document.getElementById('opacity').addEventListener('input', function() {
            currentOpacity = this.value / 100;
            document.getElementById('opacityValue').textContent = this.value;
        });

        // Update size preview
        function updateSizePreview() {
            const preview = document.getElementById('sizePreview');
            preview.style.width = currentSize + 'px';
            preview.style.height = currentSize + 'px';
        }

        // Update cursor based on tool
        function updateCursor() {
            if (currentTool === 'eraser') {
                canvas.style.cursor = 'grab';
            } else {
                canvas.style.cursor = 'crosshair';
            }
        }

        // Get mouse position relative to canvas
        function getMousePos(e) {
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            
            return {
                x: (e.clientX - rect.left) * scaleX,
                y: (e.clientY - rect.top) * scaleY
            };
        }

        // Drawing functions
        function startDrawing(e) {
            isDrawing = true;
            const pos = getMousePos(e);
            startX = pos.x;
            startY = pos.y;

            if (currentTool === 'pen' || currentTool === 'eraser') {
                ctx.beginPath();
                ctx.moveTo(startX, startY);
            }
        }

        function draw(e) {
            if (!isDrawing) return;

            const pos = getMousePos(e);
            const x = pos.x;
            const y = pos.y;

            ctx.globalAlpha = currentOpacity;

            switch (currentTool) {
                case 'pen':
                    ctx.globalCompositeOperation = 'source-over';
                    ctx.strokeStyle = currentColor;
                    ctx.lineWidth = currentSize;
                    ctx.lineTo(x, y);
                    ctx.stroke();
                    break;

                case 'eraser':
                    ctx.globalCompositeOperation = 'destination-out';
                    ctx.lineWidth = currentSize;
                    ctx.lineTo(x, y);
                    ctx.stroke();
                    break;

                case 'line':
                case 'rectangle':
                case 'circle':
                    // For shapes, we'll draw on mouse up
                    break;
            }
        }

        function stopDrawing(e) {
            if (!isDrawing) return;

            const pos = getMousePos(e);
            const endX = pos.x;
            const endY = pos.y;

            ctx.globalAlpha = currentOpacity;
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = currentColor;
            ctx.lineWidth = currentSize;

            switch (currentTool) {
                case 'line':
                    ctx.beginPath();
                    ctx.moveTo(startX, startY);
                    ctx.lineTo(endX, endY);
                    ctx.stroke();
                    break;

                case 'rectangle':
                    ctx.beginPath();
                    ctx.rect(startX, startY, endX - startX, endY - startY);
                    ctx.stroke();
                    break;

                case 'circle':
                    const radius = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
                    ctx.beginPath();
                    ctx.arc(startX, startY, radius, 0, 2 * Math.PI);
                    ctx.stroke();
                    break;
            }

            isDrawing = false;
            ctx.beginPath();
            saveState();
        }

        // Mouse events
        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mouseout', stopDrawing);

        // Touch events for mobile
        canvas.addEventListener('touchstart', function(e) {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            canvas.dispatchEvent(mouseEvent);
        });

        canvas.addEventListener('touchmove', function(e) {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            canvas.dispatchEvent(mouseEvent);
        });

        canvas.addEventListener('touchend', function(e) {
            e.preventDefault();
            const mouseEvent = new MouseEvent('mouseup', {});
            canvas.dispatchEvent(mouseEvent);
        });

        // Save sketch
        document.getElementById('saveBtn').addEventListener('click', function() {
            const imageData = canvas.toDataURL();
            const sketch = {
                id: Date.now(),
                data: imageData,
                timestamp: new Date().toLocaleString()
            };
            
            savedSketches.unshift(sketch);
            localStorage.setItem('savedSketches', JSON.stringify(savedSketches));
            
            loadSavedSketches();
            showToast('Sketch saved successfully!');
        });

        // Load sketch
        document.getElementById('loadBtn').addEventListener('click', function() {
            document.getElementById('fileInput').click();
        });

        document.getElementById('fileInput').addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    const img = new Image();
                    img.onload = function() {
                        ctx.clearRect(0, 0, canvas.width, canvas.height);
                        ctx.fillStyle = 'white';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                        
                        // Calculate scaling to fit image in canvas
                        const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
                        const x = (canvas.width - img.width * scale) / 2;
                        const y = (canvas.height - img.height * scale) / 2;
                        
                        ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
                        saveState();
                        showToast('Sketch loaded successfully!');
                    };
                    img.src = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        });

        // Clear all saved sketches
        document.getElementById('clearSavedBtn').addEventListener('click', function() {
            if (confirm('Are you sure you want to delete all saved sketches?')) {
                savedSketches = [];
                localStorage.removeItem('savedSketches');
                loadSavedSketches();
                showToast('All sketches deleted');
            }
        });

        // Load and display saved sketches
        function loadSavedSketches() {
            const grid = document.getElementById('sketchesGrid');
            
            if (savedSketches.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🎨</div>
                        <p>No saved sketches yet. Create your first masterpiece!</p>
                    </div>
                `;
                return;
            }
            
            grid.innerHTML = savedSketches.map(sketch => `
                <div class="sketch-item">
                    <img src="${sketch.data}" alt="Sketch" class="sketch-thumbnail">
                    <div class="sketch-info">${sketch.timestamp}</div>
                    <div class="sketch-actions">
                        <button class="sketch-btn delete" onclick="deleteSketch('${sketch.id}')">Delete</button>
                    </div>
                </div>
            `).join('');
        }

        // Delete sketch
        function deleteSketch(id) {
            if (confirm('Are you sure you want to delete this sketch?')) {
                savedSketches = savedSketches.filter(s => s.id != id);
                localStorage.setItem('savedSketches', JSON.stringify(savedSketches));
                loadSavedSketches();
                showToast('Sketch deleted');
            }
        }

        // Undo/Redo functionality
        function saveState() {
            historyStep++;
            if (historyStep < history.length) {
                history.length = historyStep;
            }
            history.push(canvas.toDataURL());
        }

        function undo() {
            if (historyStep > 0) {
                historyStep--;
                const img = new Image();
                img.src = history[historyStep];
                img.onload = function() {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(img, 0, 0);
                };
            }
        }

        function redo() {
            if (historyStep < history.length - 1) {
                historyStep++;
                const img = new Image();
                img.src = history[historyStep];
                img.onload = function() {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(img, 0, 0);
                };
            }
        }

        document.getElementById('undoBtn').addEventListener('click', undo);
        document.getElementById('redoBtn').addEventListener('click', redo);

        // Keyboard shortcuts
        document.addEventListener('keydown', function(e) {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case 'z':
                        e.preventDefault();
                        undo();
                        break;
                    case 'y':
                        e.preventDefault();
                        redo();
                        break;
                    case 's':
                        e.preventDefault();
                        document.getElementById('saveBtn').click();
                        break;
                    case 'o':
                        e.preventDefault();
                        document.getElementById('loadBtn').click();
                        break;
                }
            }
        });

        // Toast notification
        function showToast(message) {
            const toast = document.getElementById('toast');
            toast.textContent = message;
            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }

        // Initialize
        updateSizePreview();
        updateCursor();

        // Set initial white background
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        saveState();
    