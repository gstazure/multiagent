// Global variables
let posts = [];
let currentPost = null;
let isEditing = false;
let prompts = [];
let agents = [];
let currentEditingPrompt = null;
let currentSection = 'dashboard';

// Admin Dashboard Variables
let currentPrompts = [];
let currentAgents = [];
let selectedPromptId = null;
const API_BASE_URL = 'http://localhost:5000/api';

// DOM elements
const elements = {
    postsList: document.getElementById('postsList'),
    welcomeScreen: document.getElementById('welcomeScreen'),
    postEditor: document.getElementById('postEditor'),
    postTitle: document.getElementById('postTitle'),
    postStock: document.getElementById('postStock'),
    postDate: document.getElementById('postDate'),
    postStatus: document.getElementById('postStatus'),
    stockFilter: document.getElementById('stockFilter'),
    dateFilter: document.getElementById('dateFilter'),
    agent1Content: document.getElementById('agent1Content'),
    agent2Content: document.getElementById('agent2Content'),
    agent3Content: document.getElementById('agent3Content'),
    finalPreview: document.getElementById('finalPreview'),
    generateModal: document.getElementById('generateModal'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    stockSymbol: document.getElementById('stockSymbol'),
    stockName: document.getElementById('stockName')
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    setupAdminDashboard();
    setupEventListeners();
    loadPosts();
});



// Setup Admin Dashboard
function setupAdminDashboard() {
    setupSidebarNavigation();
    setupPreviewDrawer();
    loadAgents();
    showSection('dashboard');
}

// Sidebar Navigation
function setupSidebarNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = item.getAttribute('data-section');
            
            // Remove active class from all nav items
            navItems.forEach(nav => nav.classList.remove('active'));
            
            // Add active class to clicked item
            item.classList.add('active');
            
            // Show corresponding section
            showSection(targetSection);
        });
    });
}

// Show Section
function showSection(sectionName) {
    currentSection = sectionName;
    
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => section.style.display = 'none');
    
    // Show target section
    const targetSection = document.getElementById(`${sectionName}-section`);
    if (targetSection) {
        targetSection.style.display = 'block';
    }
    
    // Update content header
    updateContentHeader(sectionName);
    
    // Load section-specific data
    switch(sectionName) {
        case 'posts':
            loadPosts();
            break;
        case 'prompts':
            loadPrompts();
            break;
        case 'batch-summary':
            loadBatchSummary();
            break;
        default:
            // Dashboard - no specific loading needed
            break;
    }
}

// Update Content Header
function updateContentHeader(sectionName) {
    const headerTitle = document.querySelector('.content-header h1');
    const contentActions = document.querySelector('.content-actions');
    
    if (!headerTitle || !contentActions) return;
    
    // Update title
    const titles = {
        'dashboard': 'Dashboard',
        'posts': 'Posts Management',
        'prompts': 'Prompts Management',
        'batch-summary': 'Batch Summary'
    };
    
    headerTitle.textContent = titles[sectionName] || 'Dashboard';
    
    // Update actions
    contentActions.innerHTML = '';
    
    switch(sectionName) {
        case 'posts':
            contentActions.innerHTML = `
                <button class="btn btn-primary" onclick="generatePosts()">Generate Posts</button>
                <button class="btn btn-secondary" onclick="exportPosts()">Export Posts</button>
            `;
            break;
        case 'prompts':
            contentActions.innerHTML = `
                <button class="btn btn-primary" onclick="showAddPromptModal()">Add Prompt</button>
                <button class="btn btn-secondary" onclick="importPrompts()">Import</button>
                <button class="btn btn-secondary" onclick="exportPrompts()">Export</button>
            `;
            break;
        case 'batch-summary':
            contentActions.innerHTML = `
                <button class="btn btn-primary" onclick="runAnalysis()">Run Analysis</button>
                <button class="btn btn-secondary" onclick="exportAnalysis()">Export</button>
            `;
            break;
    }
}

// Preview Drawer
function setupPreviewDrawer() {
    const closeBtn = document.querySelector('.preview-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', closePreviewDrawer);
    }
}

function openPreviewDrawer() {
    const drawer = document.querySelector('.preview-drawer');
    if (drawer) {
        drawer.classList.add('open');
    }
}

function closePreviewDrawer() {
    const drawer = document.querySelector('.preview-drawer');
    if (drawer) {
        drawer.classList.remove('open');
    }
}

// Load Posts Table
function loadPostsTable(posts) {
    const tableContainer = document.querySelector('#posts-section .table-container');
    if (!tableContainer) return;
    
    if (!posts || posts.length === 0) {
        tableContainer.innerHTML = '<p class="text-muted">No posts available.</p>';
        return;
    }
    
    const table = document.createElement('table');
    table.className = 'data-table';
    table.innerHTML = `
        <thead>
            <tr>
                <th>Title</th>
                <th>Agent</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            ${posts.map(post => `
                <tr>
                    <td>${post.title || 'Untitled'}</td>
                    <td>${post.agent || 'Unknown'}</td>
                    <td><span class="status-badge status-${post.status || 'draft'}">${post.status || 'draft'}</span></td>
                    <td>${post.created_at || 'Unknown'}</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="previewPost('${post.id}')">Preview</button>
                        <button class="btn btn-sm btn-secondary" onclick="downloadPost('${post.id}')">Download</button>
                    </td>
                </tr>
            `).join('')}
        </tbody>
    `;
    
    tableContainer.innerHTML = '';
    tableContainer.appendChild(table);
}

// Preview Post
function previewPost(postId) {
    const post = mockPosts.find(p => p.id === postId);
    if (!post) return;
    
    const previewContent = document.querySelector('.preview-content');
    const previewTitle = document.querySelector('.preview-title');
    
    if (previewTitle) previewTitle.textContent = post.title || 'Untitled Post';
    if (previewContent) {
        previewContent.innerHTML = `
            <div class="preview-meta">
                <p><strong>Agent:</strong> ${post.agent || 'Unknown'}</p>
                <p><strong>Status:</strong> ${post.status || 'draft'}</p>
                <p><strong>Created:</strong> ${post.created_at || 'Unknown'}</p>
            </div>
            <div class="preview-body">
                <h4>Content:</h4>
                <div class="content-preview">${post.content || 'No content available'}</div>
            </div>
        `;
    }
    
    openPreviewDrawer();
}

// Download Post
function downloadPost(postId) {
    const post = mockPosts.find(p => p.id === postId);
    if (!post) return;
    
    const content = `Title: ${post.title}\nAgent: ${post.agent}\nStatus: ${post.status}\nCreated: ${post.created_at}\n\nContent:\n${post.content}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${post.title || 'post'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

// Load Prompts Table
function loadPromptsTable(prompts) {
    const tableContainer = document.querySelector('#prompts-section .table-container');
    if (!tableContainer) return;
    
    if (!prompts || prompts.length === 0) {
        tableContainer.innerHTML = '<p class="text-muted">No prompts available.</p>';
        return;
    }
    
    const table = document.createElement('table');
    table.className = 'data-table';
    table.innerHTML = `
        <thead>
            <tr>
                <th>Name</th>
                <th>Agent</th>
                <th>Category</th>
                <th>Updated</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            ${prompts.map(prompt => `
                <tr>
                    <td>${prompt.name || 'Untitled'}</td>
                    <td>${prompt.agent_name || 'Unknown'}</td>
                    <td>${prompt.category || 'General'}</td>
                    <td>${prompt.updated_at || 'Unknown'}</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="previewPrompt('${prompt.id}')">Preview</button>
                        <button class="btn btn-sm btn-secondary" onclick="editPrompt('${prompt.id}')">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="deletePrompt('${prompt.id}')">Delete</button>
                    </td>
                </tr>
            `).join('')}
        </tbody>
    `;
    
    tableContainer.innerHTML = '';
    tableContainer.appendChild(table);
}

// Preview Prompt
function previewPrompt(promptId) {
    const prompt = currentPrompts.find(p => p.id === promptId);
    if (!prompt) return;
    
    const previewContent = document.querySelector('.preview-content');
    const previewTitle = document.querySelector('.preview-title');
    
    if (previewTitle) previewTitle.textContent = prompt.name || 'Untitled Prompt';
    if (previewContent) {
        previewContent.innerHTML = `
            <div class="preview-meta">
                <p><strong>Agent:</strong> ${prompt.agent_name || 'Unknown'}</p>
                <p><strong>Category:</strong> ${prompt.category || 'General'}</p>
                <p><strong>Updated:</strong> ${prompt.updated_at || 'Unknown'}</p>
            </div>
            <div class="preview-body">
                <h4>Content:</h4>
                <div class="content-preview"><pre>${prompt.content || 'No content available'}</pre></div>
            </div>
        `;
    }
    
    openPreviewDrawer();
}

// Load Batch Summary
function loadBatchSummary() {
    const tableContainer = document.querySelector('#batch-summary-section .table-container');
    if (!tableContainer) return;
    
    // Mock batch summary data
    const summaryData = [
        { batch_id: 'B001', posts_count: 25, success_rate: '96%', avg_quality: 4.2, created: '2024-01-15' },
        { batch_id: 'B002', posts_count: 30, success_rate: '93%', avg_quality: 4.0, created: '2024-01-14' },
        { batch_id: 'B003', posts_count: 20, success_rate: '98%', avg_quality: 4.5, created: '2024-01-13' }
    ];
    
    const table = document.createElement('table');
    table.className = 'data-table';
    table.innerHTML = `
        <thead>
            <tr>
                <th>Batch ID</th>
                <th>Posts Count</th>
                <th>Success Rate</th>
                <th>Avg Quality</th>
                <th>Created</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            ${summaryData.map(batch => `
                <tr>
                    <td>${batch.batch_id}</td>
                    <td>${batch.posts_count}</td>
                    <td>${batch.success_rate}</td>
                    <td>${batch.avg_quality}</td>
                    <td>${batch.created}</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="viewBatchDetails('${batch.batch_id}')">View</button>
                        <button class="btn btn-sm btn-secondary" onclick="exportBatch('${batch.batch_id}')">Export</button>
                    </td>
                </tr>
            `).join('')}
        </tbody>
    `;
    
    tableContainer.innerHTML = '';
    tableContainer.appendChild(table);
}

// Display Batch Summary
function displayBatchSummary() {
    loadBatchSummary();
}

// Run Analysis
function runAnalysis() {
    alert('Analysis feature coming soon!');
}

// Show Add Prompt Modal
function showAddPromptModal() {
    openPromptModal();
    });
    
    // Modal close buttons
    document.getElementById('close-prompt-modal').addEventListener('click', () => {
        closePromptModal();
    });
    
    document.getElementById('cancel-prompt').addEventListener('click', () => {
        closePromptModal();
    });
    
    // Save prompt button
    document.getElementById('save-prompt').addEventListener('click', () => {
        savePrompt();
    });
    
    // Filter change events
    document.getElementById('agent-filter').addEventListener('change', () => {
        filterPrompts();
    });
    
    document.getElementById('status-filter').addEventListener('change', () => {
        filterPrompts();
    });
}

// Load Agents
async function loadAgents() {
    try {
        const response = await fetch(`${API_BASE_URL}/agents`);
        if (response.ok) {
            currentAgents = await response.json();
            populateAgentSelects();
        } else {
            // Fallback to default agents if API is not available
            currentAgents = [
                { id: 1, name: 'News Finder', description: 'Finds relevant news and market data' },
                { id: 2, name: 'Content Strategist', description: 'Develops content strategy and angles' },
                { id: 3, name: 'Post Writer', description: 'Generates final social media posts' }
            ];
            populateAgentSelects();
        }
    } catch (error) {
        console.error('Error loading agents:', error);
        // Use fallback agents
        currentAgents = [
            { id: 1, name: 'News Finder', description: 'Finds relevant news and market data' },
            { id: 2, name: 'Content Strategist', description: 'Develops content strategy and angles' },
            { id: 3, name: 'Post Writer', description: 'Generates final social media posts' }
        ];
        populateAgentSelects();
    }
}

// Populate Agent Select Dropdowns
function populateAgentSelects() {
    const agentFilter = document.getElementById('agent-filter');
    const promptAgent = document.getElementById('prompt-agent');
    
    // Clear existing options (except "All Agents" for filter)
    agentFilter.innerHTML = '<option value="">All Agents</option>';
    promptAgent.innerHTML = '<option value="">Select Agent</option>';
    
    currentAgents.forEach(agent => {
        const filterOption = document.createElement('option');
        filterOption.value = agent.id;
        filterOption.textContent = agent.name;
        agentFilter.appendChild(filterOption);
        
        const promptOption = document.createElement('option');
        promptOption.value = agent.id;
        promptOption.textContent = agent.name;
        promptAgent.appendChild(promptOption);
    });
}

// Load Prompts
async function loadPrompts() {
    try {
        const response = await fetch(`${API_BASE_URL}/prompts`);
        if (response.ok) {
            currentPrompts = await response.json();
        } else {
            // Fallback to mock data if API is not available
            currentPrompts = [
                {
                    id: 1,
                    agent_id: 1,
                    agent_name: 'News Finder',
                    name: 'default',
                    category: 'News',
                    content: 'You are a financial news finder. Find relevant news for {stock_name} ({stock_symbol}).',
                    is_active: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                },
                {
                    id: 2,
                    agent_id: 2,
                    agent_name: 'Content Strategist',
                    name: 'default',
                    category: 'Strategy',
                    content: 'You are a content strategist. Create content strategy for {stock_name} based on: {agent_one_output}',
                    is_active: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                },
                {
                    id: 3,
                    agent_id: 3,
                    agent_name: 'Post Writer',
                    name: 'default',
                    category: 'Content',
                    content: 'You are a post writer. Create engaging social media posts for {stock_name} using: {agent_two_output}',
                    is_active: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                }
            ];
        }
        displayPrompts();
        updatePromptsStats();
        
        // Also update the prompts table if we're on the prompts section
        if (currentSection === 'prompts') {
            loadPromptsTable(currentPrompts);
        }
    } catch (error) {
        console.error('Error loading prompts:', error);
        // Use fallback mock data
        currentPrompts = [
            {
                id: 1,
                agent_id: 1,
                agent_name: 'News Finder',
                name: 'default',
                category: 'News',
                content: 'You are a financial news finder. Find relevant news for {stock_name} ({stock_symbol}).',
                is_active: true,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }
        ];
        displayPrompts();
        updatePromptsStats();
        
        // Also update the prompts table if we're on the prompts section
        if (currentSection === 'prompts') {
            loadPromptsTable(currentPrompts);
        }
    }
}

// Display Prompts
function displayPrompts() {
    const promptsContainer = document.getElementById('prompts-items');
    if (!promptsContainer) {
        // If we're on the new admin dashboard, use the table view
        if (currentSection === 'prompts') {
            loadPromptsTable(currentPrompts);
        }
        return;
    }
    
    promptsContainer.innerHTML = '';
    
    const filteredPrompts = getFilteredPrompts();
    
    if (filteredPrompts.length === 0) {
        promptsContainer.innerHTML = '<div class="no-prompts">No prompts found</div>';
        return;
    }
    
    filteredPrompts.forEach(prompt => {
        const agent = currentAgents.find(a => a.id === prompt.agent_id);
        const promptElement = createPromptElement(prompt, agent);
        promptsContainer.appendChild(promptElement);
    });
}

// Create Prompt Element
function createPromptElement(prompt, agent) {
    const div = document.createElement('div');
    div.className = 'prompt-item';
    div.dataset.promptId = prompt.id;
    
    const preview = prompt.content.length > 100 ? 
        prompt.content.substring(0, 100) + '...' : prompt.content;
    
    div.innerHTML = `
        <div class="prompt-item-header">
            <div class="prompt-item-name">${prompt.name}</div>
            <div class="prompt-item-agent">${agent ? agent.name : 'Unknown Agent'}</div>
        </div>
        <div class="prompt-item-status">
            <div class="status-indicator ${prompt.is_active ? '' : 'inactive'}"></div>
            <span>${prompt.is_active ? 'Active' : 'Inactive'}</span>
        </div>
        <div class="prompt-item-preview">${preview}</div>
    `;
    
    div.addEventListener('click', () => {
        selectPrompt(prompt.id);
        displayPromptEditor(prompt);
    });
    
    return div;
}

// Select Prompt
function selectPrompt(promptId) {
    selectedPromptId = promptId;
    
    // Update visual selection
    document.querySelectorAll('.prompt-item').forEach(item => {
        item.classList.remove('active');
    });
    
    const selectedItem = document.querySelector(`[data-prompt-id="${promptId}"]`);
    if (selectedItem) {
        selectedItem.classList.add('active');
    }
}

// Display Prompt Editor
function displayPromptEditor(prompt) {
    const editor = document.getElementById('prompt-editor');
    const agent = currentAgents.find(a => a.id === prompt.agent_id);
    
    editor.innerHTML = `
        <div class="prompt-editor-content">
            <div class="prompt-editor-header">
                <h3 class="prompt-editor-title">${prompt.name} - ${agent ? agent.name : 'Unknown Agent'}</h3>
                <div class="prompt-editor-actions">
                    <button class="btn btn-secondary btn-sm" onclick="editPrompt(${prompt.id})">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deletePrompt(${prompt.id})">Delete</button>
                </div>
            </div>
            <div class="prompt-editor-form">
                <div class="form-group">
                    <label>Status:</label>
                    <div class="prompt-item-status">
                        <div class="status-indicator ${prompt.is_active ? '' : 'inactive'}"></div>
                        <span>${prompt.is_active ? 'Active' : 'Inactive'}</span>
                    </div>
                </div>
                <div class="form-group">
                    <label>Content:</label>
                    <textarea readonly>${prompt.content}</textarea>
                </div>
                <div class="prompt-variables">
                    <h4>Available Variables:</h4>
                    <div class="variable-tags">
                        <span class="variable-tag">{stock_name}</span>
                        <span class="variable-tag">{stock_symbol}</span>
                        <span class="variable-tag">{agent_one_output}</span>
                        <span class="variable-tag">{agent_two_output}</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Get Filtered Prompts
function getFilteredPrompts() {
    const agentFilter = document.getElementById('agent-filter').value;
    const statusFilter = document.getElementById('status-filter').value;
    
    return currentPrompts.filter(prompt => {
        const agentMatch = !agentFilter || prompt.agent_id == agentFilter;
        const statusMatch = !statusFilter || 
            (statusFilter === 'active' && prompt.is_active) ||
            (statusFilter === 'inactive' && !prompt.is_active);
        
        return agentMatch && statusMatch;
    });
}

// Filter Prompts
function filterPrompts() {
    displayPrompts();
    updatePromptsStats();
}

// Update Prompts Stats
function updatePromptsStats() {
    const filteredPrompts = getFilteredPrompts();
    const statsElement = document.getElementById('prompts-stats');
    statsElement.textContent = `${filteredPrompts.length} prompt${filteredPrompts.length !== 1 ? 's' : ''}`;
}

// Open Prompt Modal
function openPromptModal(prompt = null) {
    const modal = document.getElementById('prompt-modal');
    const title = document.getElementById('prompt-modal-title');
    const form = document.getElementById('prompt-form');
    
    if (prompt) {
        title.textContent = 'Edit Prompt';
        document.getElementById('prompt-agent').value = prompt.agent_id;
        document.getElementById('prompt-name').value = prompt.name;
        document.getElementById('prompt-content').value = prompt.content;
        document.getElementById('prompt-active').checked = prompt.is_active;
    } else {
        title.textContent = 'Add New Prompt';
        form.reset();
        document.getElementById('prompt-active').checked = true;
    }
    
    modal.style.display = 'flex';
}

// Close Prompt Modal
function closePromptModal() {
    const modal = document.getElementById('prompt-modal');
    modal.style.display = 'none';
}

// Save Prompt
async function savePrompt() {
    const agentId = document.getElementById('prompt-agent').value;
    const name = document.getElementById('prompt-name').value;
    const content = document.getElementById('prompt-content').value;
    const isActive = document.getElementById('prompt-active').checked;
    
    if (!agentId || !name || !content) {
        alert('Please fill in all required fields');
        return;
    }
    
    const promptData = {
        agent_id: parseInt(agentId),
        name: name,
        content: content,
        is_active: isActive
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/prompts`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(promptData)
        });
        
        if (response.ok) {
            closePromptModal();
            loadPrompts();
            showNotification('Prompt saved successfully', 'success');
        } else {
            throw new Error('Failed to save prompt');
        }
    } catch (error) {
        console.error('Error saving prompt:', error);
        showNotification('Error saving prompt. API may not be available.', 'error');
    }
}

// Edit Prompt
function editPrompt(promptId) {
    const prompt = currentPrompts.find(p => p.id === promptId);
    if (prompt) {
        openPromptModal(prompt);
    }
}

// Delete Prompt
async function deletePrompt(promptId) {
    if (!confirm('Are you sure you want to delete this prompt?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/prompts/${promptId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadPrompts();
            // Clear editor if deleted prompt was selected
            if (selectedPromptId === promptId) {
                document.getElementById('prompt-editor').innerHTML = `
                    <div class="editor-placeholder">
                        <h3>Select a prompt to edit</h3>
                        <p>Choose a prompt from the list to view and edit its content.</p>
                    </div>
                `;
                selectedPromptId = null;
            }
            showNotification('Prompt deleted successfully', 'success');
        } else {
            throw new Error('Failed to delete prompt');
        }
    } catch (error) {
        console.error('Error deleting prompt:', error);
        showNotification('Error deleting prompt. API may not be available.', 'error');
    }
}

// Import Prompts
async function importPrompts() {
    try {
        const response = await fetch(`${API_BASE_URL}/prompts/import`, {
            method: 'POST'
        });
        
        if (response.ok) {
            loadPrompts();
            showNotification('Prompts imported successfully', 'success');
        } else {
            throw new Error('Failed to import prompts');
        }
    } catch (error) {
        console.error('Error importing prompts:', error);
        showNotification('Error importing prompts. API may not be available.', 'error');
    }
}

// Export Prompts
async function exportPrompts() {
    try {
        const response = await fetch(`${API_BASE_URL}/prompts/export`, {
            method: 'POST'
        });
        
        if (response.ok) {
            showNotification('Prompts exported successfully', 'success');
        } else {
            throw new Error('Failed to export prompts');
        }
    } catch (error) {
        console.error('Error exporting prompts:', error);
        showNotification('Error exporting prompts. API may not be available.', 'error');
    }
}

// Show Notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        color: white;
        font-weight: 500;
        z-index: 10000;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    `;
    
    // Set background color based on type
    switch (type) {
        case 'success':
            notification.style.backgroundColor = '#10b981';
            break;
        case 'error':
            notification.style.backgroundColor = '#ef4444';
            break;
        default:
            notification.style.backgroundColor = '#3b82f6';
    }
    
    // Add to page
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

function initializeApp() {
    console.log('Stock Analysis Post Manager initialized');
    showWelcomeScreen();
    updateContentActions();
}

function setupEventListeners() {
    // Admin dashboard navigation is handled in setupSidebarNavigation()
    
    // Legacy header buttons (if they exist)
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadPosts);
    }
    
    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn) {
        generateBtn.addEventListener('click', showGenerateModal);
    }
    
    // Filter controls (legacy)
    if (elements.stockFilter) {
        elements.stockFilter.addEventListener('change', filterPosts);
    }
    if (elements.dateFilter) {
        elements.dateFilter.addEventListener('change', filterPosts);
    }
    
    const clearFiltersBtn = document.getElementById('clearFilters');
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearFilters);
    }
    
    // Editor controls (legacy)
    const saveBtn = document.getElementById('saveBtn');
    if (saveBtn) {
        saveBtn.addEventListener('click', saveCurrentPost);
    }
    
    const previewBtn = document.getElementById('previewBtn');
    if (previewBtn) {
        previewBtn.addEventListener('click', togglePreview);
    }
    
    // Tab controls (legacy)
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (typeof switchTab === 'function') {
                switchTab(e.target.dataset.tab);
            }
        });
    });
    
    // Modal controls (legacy)
    const confirmGenerateBtn = document.getElementById('confirmGenerate');
    if (confirmGenerateBtn) {
        confirmGenerateBtn.addEventListener('click', generateNewPost);
    }
    
    const cancelGenerateBtn = document.getElementById('cancelGenerate');
    if (cancelGenerateBtn) {
        cancelGenerateBtn.addEventListener('click', hideGenerateModal);
    }
    
    const modalCloseBtn = document.querySelector('.modal-close');
    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', hideGenerateModal);
    }
    
    // Close modal on outside click (legacy)
    if (elements.generateModal) {
        elements.generateModal.addEventListener('click', (e) => {
            if (e.target === elements.generateModal) {
                hideGenerateModal();
            }
        });
    }
    
    // Content change detection
    [elements.agent1Content, elements.agent2Content, elements.agent3Content].forEach(textarea => {
        if (textarea) {
            textarea.addEventListener('input', () => {
                isEditing = true;
                updateSaveButtonState();
            });
        }
    });
    
    // Preview drawer event listeners
    setupPreviewDrawerEventListeners();
}

async function loadPosts() {
    showLoading(true);
    
    try {
        // Load the batch summary JSON file to get real post data
        const response = await fetch('./batch_summary.json');
        if (!response.ok) {
            throw new Error('Failed to load batch summary');
        }
        
        const batchData = await response.json();
        posts = [];
        
        // Convert batch data to our post format
        for (const detail of batchData.details) {
            if (detail.status === 'success') {
                const post = {
                    id: `${detail.stock.symbol}_20250831_135311`,
                    fileName: `${detail.stock.symbol}_20250831_135311.html`,
                    filename: `${detail.stock.symbol}_20250831_135311.html`,
                    title: `${detail.stock.name} Analysis`,
                    content: detail.agent_three_result.content || 'No content available',
                    agent: 'multi_agent_system',
                    stock: detail.stock.symbol,
                    stockName: detail.stock.name,
                    date: '31/08/2025',
                    created_at: '2025-08-31T13:53:11Z',
                    timestamp: '20250831_135311',
                    status: 'completed',
                    agents: {
                        agent1: {
                            status: 'success',
                            content: detail.agent_one_result.content || 'No content available'
                        },
                        agent2: {
                            status: 'success',
                            content: detail.agent_two_result.content || 'No content available'
                        },
                        agent3: {
                            status: 'success',
                            content: detail.agent_three_result.content || 'No content available'
                        }
                    }
                };
                posts.push(post);
            }
        }
        
        updatePostsList();
        updateStockFilter();
        
    } catch (error) {
        console.error('Error loading posts:', error);
        showNotification('Failed to load real post data, using fallback', 'warning');
        
        // Fallback to mock data if real data fails to load
        await loadMockPosts();
    } finally {
        showLoading(false);
    }
}

async function loadMockPosts() {
    // Fallback mock data if real data fails to load
    const postFiles = [
        'HDFCBANK_20250831_135311.html',
        'ICICIBANK_20250831_135311.html',
        'SBIN_20250831_135311.html',
        'KOTAKBANK_20250831_135311.html',
        'AXISBANK_20250831_135311.html'
    ];
    
    posts = [];
    
    for (const fileName of postFiles) {
        const post = await loadPostFromFile(fileName);
        if (post) {
            posts.push(post);
        }
    }
    
    updatePostsList();
    updateStockFilter();
}

async function loadPostFromFile(fileName) {
    // Fallback mock data creation
    const stockSymbol = fileName.split('_')[0];
    const dateStr = fileName.split('_')[1];
    const timeStr = fileName.split('_')[2].replace('.html', '');
    
    const stockNames = {
        'HDFCBANK': 'HDFC Bank',
        'ICICIBANK': 'ICICI Bank',
        'SBIN': 'State Bank of India',
        'KOTAKBANK': 'Kotak Mahindra Bank',
        'AXISBANK': 'Axis Bank'
    };
    
    const post = {
        id: fileName,
        fileName: fileName,
        stock: {
            symbol: stockSymbol,
            name: stockNames[stockSymbol] || stockSymbol
        },
        date: formatDate(dateStr),
        timestamp: `${dateStr}_${timeStr}`,
        status: 'success',
        agents: {
            agent1: {
                status: 'success',
                content: generateMockContent('news', stockNames[stockSymbol] || stockSymbol)
            },
            agent2: {
                status: 'success',
                content: generateMockContent('strategy', stockNames[stockSymbol] || stockSymbol)
            },
            agent3: {
                status: 'success',
                content: generateMockContent('post', stockNames[stockSymbol] || stockSymbol)
            }
        }
    };
    
    return post;
}

function generateMockContent(type, stockName) {
    const contents = {
        news: `Recent developments for ${stockName}:\n\n• Strong Q4 FY24 financial results announced\n• Net profit growth of 15-20% year-on-year\n• Improved asset quality metrics\n• Positive analyst recommendations\n• Strategic initiatives in digital banking\n\nKey metrics show continued strength in core banking operations with healthy loan growth and stable margins.`,
        
        strategy: `**Content Angle:** "${stockName}: Navigating Growth in a Dynamic Market"\n\n**Tone:** Analytical, confident, and strategically optimistic\n\n**Key Focus Areas:**\n• Financial performance analysis\n• Market positioning insights\n• Future growth prospects\n• Risk assessment and mitigation\n\nThis approach balances factual reporting with strategic insights for informed investment decisions.`,
        
        post: `<p>${stockName} continues to demonstrate strong operational performance in the current market environment. The bank's latest quarterly results showcase robust growth across key metrics.</p>\n\n<p>Key highlights include improved profitability, enhanced asset quality, and strategic digital transformation initiatives. The management's focus on sustainable growth and risk management positions the bank well for future opportunities.</p>\n\n<p>Looking ahead, ${stockName} appears well-positioned to capitalize on emerging market trends while maintaining its competitive edge in the banking sector.</p>`
    };
    
    return contents[type] || 'Content not available';
}

function formatDate(dateStr) {
    if (dateStr.length === 8) {
        const year = dateStr.substring(0, 4);
        const month = dateStr.substring(4, 6);
        const day = dateStr.substring(6, 8);
        return `${day}/${month}/${year}`;
    }
    return dateStr;
}

function updatePostsList() {
    if (elements.postsList) {
        elements.postsList.innerHTML = '';
        
        if (posts.length === 0) {
            elements.postsList.innerHTML = '<p class="no-posts">No posts found. Generate a new post to get started.</p>';
            return;
        }
        
        posts.forEach(post => {
            const postElement = createPostListItem(post);
            elements.postsList.appendChild(postElement);
        });
    }
    
    // Also update the posts table if we're on the posts section
    if (currentSection === 'posts') {
        loadPostsTable(posts);
    }
}

function createPostListItem(post) {
    const div = document.createElement('div');
    div.className = 'post-item';
    div.dataset.postId = post.id;
    
    div.innerHTML = `
        <div class="post-item-header">
            <span class="post-stock">${post.stock.symbol}</span>
            <span class="post-date">${post.date}</span>
        </div>
        <div class="post-status status-${post.status}">
            <i class="fas fa-${post.status === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            ${post.status.charAt(0).toUpperCase() + post.status.slice(1)}
        </div>
    `;
    
    div.addEventListener('click', () => selectPost(post));
    
    return div;
}

function updateStockFilter() {
    if (!elements.stockFilter) {
        // Stock filter might not exist in admin dashboard, that's okay
        return;
    }
    
    const uniqueStocks = [...new Set(posts.map(post => post.stock || (post.stock && post.stock.symbol)))];
    
    elements.stockFilter.innerHTML = '<option value="">All Stocks</option>';
    
    uniqueStocks.forEach(stock => {
        const option = document.createElement('option');
        option.value = stock;
        option.textContent = stock;
        elements.stockFilter.appendChild(option);
    });
}

function filterPosts() {
    const stockFilter = elements.stockFilter.value;
    const dateFilter = elements.dateFilter.value;
    
    const filteredPosts = posts.filter(post => {
        const matchesStock = !stockFilter || post.stock.symbol === stockFilter;
        const matchesDate = !dateFilter || post.date.includes(dateFilter.split('-').reverse().join('/'));
        
        return matchesStock && matchesDate;
    });
    
    // Update display with filtered posts
    elements.postsList.innerHTML = '';
    
    if (filteredPosts.length === 0) {
        elements.postsList.innerHTML = '<p class="no-posts">No posts match the current filters.</p>';
        return;
    }
    
    filteredPosts.forEach(post => {
        const postElement = createPostListItem(post);
        elements.postsList.appendChild(postElement);
    });
}

function clearFilters() {
    elements.stockFilter.value = '';
    elements.dateFilter.value = '';
    updatePostsList();
}

function selectPost(post) {
    // Remove active class from all post items
    document.querySelectorAll('.post-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to selected post
    document.querySelector(`[data-post-id="${post.id}"]`).classList.add('active');
    
    currentPost = post;
    showPostEditor(post);
}

function showPostEditor(post) {
    elements.welcomeScreen.style.display = 'none';
    elements.postEditor.style.display = 'block';
    
    // Update post info
    elements.postTitle.textContent = `${post.stock.name} Analysis`;
    elements.postStock.innerHTML = `<i class="fas fa-building"></i> ${post.stock.symbol}`;
    elements.postDate.innerHTML = `<i class="fas fa-calendar"></i> ${post.date}`;
    elements.postStatus.innerHTML = `<i class="fas fa-${post.status === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${post.status.charAt(0).toUpperCase() + post.status.slice(1)}`;
    elements.postStatus.className = `meta-item status-${post.status}`;
    
    // Load content into textareas
    elements.agent1Content.value = post.agents.agent1.content || '';
    elements.agent2Content.value = post.agents.agent2.content || '';
    elements.agent3Content.value = post.agents.agent3.content || '';
    
    // Update final preview
    updateFinalPreview();
    
    // Reset editing state
    isEditing = false;
    updateSaveButtonState();
    
    // Show first tab
    switchTab('agent1');
}

function showWelcomeScreen() {
    elements.welcomeScreen.style.display = 'flex';
    elements.postEditor.style.display = 'none';
    currentPost = null;
}

function switchTab(tabName) {
    // Remove active class from all tabs and content
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    // Add active class to selected tab and content
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}Tab`).classList.add('active');
    
    // Update final preview if final tab is selected
    if (tabName === 'final') {
        updateFinalPreview();
    }
}

function updateFinalPreview() {
    const agent3Content = elements.agent3Content.value;
    
    // Extract HTML content from agent 3 (remove ```html and ``` if present)
    let htmlContent = agent3Content;
    if (htmlContent.includes('```html')) {
        htmlContent = htmlContent.replace(/```html\s*/, '').replace(/```\s*$/, '');
    }
    
    elements.finalPreview.innerHTML = htmlContent || '<p>No content available for preview.</p>';
}

function saveCurrentPost() {
    if (!currentPost) return;
    
    // Update post data with current content
    currentPost.agents.agent1.content = elements.agent1Content.value;
    currentPost.agents.agent2.content = elements.agent2Content.value;
    currentPost.agents.agent3.content = elements.agent3Content.value;
    
    // In a real implementation, this would save to the server/file system
    console.log('Saving post:', currentPost);
    
    // Simulate save operation
    showLoading(true, 'Saving changes...');
    
    setTimeout(() => {
        showLoading(false);
        isEditing = false;
        updateSaveButtonState();
        showNotification('Post saved successfully!', 'success');
        updateFinalPreview();
    }, 1000);
}

function updateSaveButtonState() {
    const saveBtn = document.getElementById('saveBtn');
    if (isEditing) {
        saveBtn.classList.add('btn-warning');
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes *';
    } else {
        saveBtn.classList.remove('btn-warning');
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
    }
}

function togglePreview() {
    const finalTab = document.querySelector('[data-tab="final"]');
    finalTab.click();
}

function showGenerateModal() {
    elements.generateModal.style.display = 'block';
    elements.stockSymbol.focus();
}

function hideGenerateModal() {
    elements.generateModal.style.display = 'none';
    elements.stockSymbol.value = '';
    elements.stockName.value = '';
}

function generateNewPost() {
    const stockSymbol = elements.stockSymbol.value.trim().toUpperCase();
    const stockName = elements.stockName.value.trim();
    
    if (!stockSymbol) {
        showNotification('Please enter a stock symbol', 'error');
        return;
    }
    
    hideGenerateModal();
    showLoading(true, 'Generating new post...');
    
    // Simulate post generation
    setTimeout(() => {
        const newPost = {
            id: `${stockSymbol}_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}`,
            fileName: `${stockSymbol}_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}.html`,
            stock: {
                symbol: stockSymbol,
                name: stockName || stockSymbol
            },
            date: new Date().toLocaleDateString('en-GB'),
            timestamp: new Date().toISOString(),
            status: 'success',
            agents: {
                agent1: {
                    status: 'success',
                    content: generateMockContent('news', stockName || stockSymbol)
                },
                agent2: {
                    status: 'success',
                    content: generateMockContent('strategy', stockName || stockSymbol)
                },
                agent3: {
                    status: 'success',
                    content: generateMockContent('post', stockName || stockSymbol)
                }
            }
        };
        
        posts.unshift(newPost);
        updatePostsList();
        updateStockFilter();
        selectPost(newPost);
        
        showLoading(false);
        showNotification('New post generated successfully!', 'success');
    }, 2000);
}

function showLoading(show, message = 'Loading...') {
    if (show) {
        elements.loadingOverlay.style.display = 'block';
        elements.loadingOverlay.querySelector('p').textContent = message;
    } else {
        elements.loadingOverlay.style.display = 'none';
    }
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
        <button class="notification-close">&times;</button>
    `;
    
    // Add styles for notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#d4edda' : type === 'error' ? '#f8d7da' : '#d1ecf1'};
        color: ${type === 'success' ? '#155724' : type === 'error' ? '#721c24' : '#0c5460'};
        padding: 1rem 1.5rem;
        border-radius: 8px;
        border: 1px solid ${type === 'success' ? '#c3e6cb' : type === 'error' ? '#f5c6cb' : '#bee5eb'};
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        z-index: 3000;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        max-width: 400px;
        animation: slideInRight 0.3s ease;
    `;
    
    // Add to document
    document.body.appendChild(notification);
    
    // Close button functionality
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.remove();
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Add CSS for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .notification-close {
        background: none;
        border: none;
        font-size: 1.2rem;
        cursor: pointer;
        margin-left: auto;
        opacity: 0.7;
        transition: opacity 0.3s ease;
    }
    
    .notification-close:hover {
        opacity: 1;
    }
`;
document.head.appendChild(notificationStyles);

// New admin layout functions
function switchSection(section) {
    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-section="${section}"]`)?.classList.add('active');
    
    // Update content sections
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.remove('active');
    });
    document.getElementById(`${section}-section`)?.classList.add('active');
    
    // Update page title
    const titles = {
        'dashboard': 'Dashboard',
        'posts': 'Posts',
        'prompts': 'Prompts',
        'batch-summary': 'Batch Summary'
    };
    const titleElement = document.getElementById('page-title');
    if (titleElement) {
        titleElement.textContent = titles[section];
    }
    
    currentSection = section;
    updateContentActions();
    
    // Load section-specific data
    if (section === 'posts') {
        loadPostsTable();
    } else if (section === 'prompts') {
        loadPromptsTable();
    } else if (section === 'batch-summary') {
        loadBatchSummary();
    }
}

function updateContentActions() {
    const actionsContainer = document.getElementById('content-actions');
    if (!actionsContainer) return;
    
    actionsContainer.innerHTML = '';
    
    if (currentSection === 'prompts') {
        actionsContainer.innerHTML = `
            <button class="btn btn-primary" onclick="showAddPromptModal()">Add Prompt</button>
            <button class="btn btn-secondary" onclick="importPrompts()">Import</button>
            <button class="btn btn-secondary" onclick="exportPrompts()">Export</button>
        `;
    } else if (currentSection === 'posts') {
        actionsContainer.innerHTML = `
            <button class="btn btn-primary" onclick="runAnalysis()">Generate New Post</button>
            <button class="btn btn-secondary" onclick="refreshPosts()">Refresh</button>
        `;
    } else if (currentSection === 'batch-summary') {
        actionsContainer.innerHTML = `
            <button class="btn btn-primary" onclick="loadBatchSummary()">Refresh</button>
        `;
    }
}

function setupPreviewDrawerEventListeners() {
    // Close drawer when clicking outside
    document.addEventListener('click', function(e) {
        const drawer = document.getElementById('preview-drawer');
        if (!drawer) return;
        
        const isClickInsideDrawer = drawer.contains(e.target);
        const isPreviewButton = e.target.closest('[onclick*="preview"]');
        
        if (!isClickInsideDrawer && !isPreviewButton && drawer.classList.contains('open')) {
            closePreviewDrawer();
        }
    });
}

function openPreviewDrawer(title, content) {
    const drawer = document.getElementById('preview-drawer');
    const drawerTitle = document.getElementById('drawer-title');
    const drawerContent = document.getElementById('drawer-content');
    
    if (!drawer || !drawerTitle || !drawerContent) return;
    
    drawerTitle.textContent = title;
    drawerContent.innerHTML = content;
    drawer.classList.add('open');
    
    // Adjust main content margin
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.style.marginRight = '400px';
    }
}

function closePreviewDrawer() {
    const drawer = document.getElementById('preview-drawer');
    if (!drawer) return;
    
    drawer.classList.remove('open');
    
    // Reset main content margin
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.style.marginRight = '0';
    }
}

function loadPostsTable() {
    const tableBody = document.getElementById('posts-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    posts.forEach(post => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${post.stock}</td>
            <td>${post.date}</td>
            <td><span class="status-badge ${post.status === 'completed' ? 'success' : 'warning'}">${post.status}</span></td>
            <td>
                <button class="btn btn-sm btn-outline" onclick="previewPost('${post.filename}')">Preview</button>
                <button class="btn btn-sm btn-outline" onclick="downloadPost('${post.filename}')">Download</button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function previewPost(filename) {
    // Find the post data
    const post = posts.find(p => p.filename === filename);
    if (!post) return;
    
    // Load and display the post content
    fetch(`/outputs/${filename}`)
        .then(response => response.text())
        .then(html => {
            openPreviewDrawer(`${post.stock} - ${post.date}`, html);
        })
        .catch(error => {
            openPreviewDrawer(`${post.stock} - ${post.date}`, '<p>Error loading post content</p>');
        });
}

function downloadPost(filename) {
    const link = document.createElement('a');
    link.href = `/outputs/${filename}`;
    link.download = filename;
    link.click();
}

function refreshPosts() {
    loadPosts();
    if (currentSection === 'posts') {
        loadPostsTable();
    }
}

function loadPromptsTable() {
    const tableBody = document.getElementById('prompts-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    currentPrompts.forEach(prompt => {
        const agent = currentAgents.find(a => a.id === prompt.agent_id);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${prompt.name}</td>
            <td>${agent ? agent.name : 'Unknown Agent'}</td>
            <td><span class="status-badge ${prompt.is_active ? 'success' : 'warning'}">${prompt.is_active ? 'Active' : 'Inactive'}</span></td>
            <td>${prompt.created_at ? new Date(prompt.created_at).toLocaleDateString() : 'N/A'}</td>
            <td>
                <button class="btn btn-sm btn-outline" onclick="previewPrompt(${prompt.id})">Preview</button>
                <button class="btn btn-sm btn-outline" onclick="editPrompt(${prompt.id})">Edit</button>
                <button class="btn btn-sm btn-outline" onclick="deletePrompt(${prompt.id})">Delete</button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function previewPrompt(promptId) {
    const prompt = currentPrompts.find(p => p.id === promptId);
    if (!prompt) return;
    
    const agent = currentAgents.find(a => a.id === prompt.agent_id);
    const content = `
        <div class="prompt-preview">
            <h4>Agent: ${agent ? agent.name : 'Unknown Agent'}</h4>
            <p><strong>Status:</strong> ${prompt.is_active ? 'Active' : 'Inactive'}</p>
            <div class="prompt-content">
                <h5>Content:</h5>
                <pre style="white-space: pre-wrap; background: #f8f9fa; padding: 1rem; border-radius: 4px; font-size: 0.875rem;">${prompt.content}</pre>
            </div>
        </div>
    `;
    
    openPreviewDrawer(`Prompt: ${prompt.name}`, content);
}

function loadBatchSummary() {
    // Load batch summary data
    fetch('./batch_summary.json')
        .then(response => response.json())
        .then(data => {
            displayBatchSummary(data);
        })
        .catch(error => {
            console.error('Error loading batch summary:', error);
            showNotification('Error loading batch summary', 'error');
        });
}

function displayBatchSummary(data) {
    const container = document.getElementById('batch-summary-content');
    if (!container) return;
    
    container.innerHTML = `
        <div class="batch-summary">
            <div class="summary-stats">
                <div class="stat-card">
                    <h3>${data.summary.total_stocks}</h3>
                    <p>Total Stocks</p>
                </div>
                <div class="stat-card">
                    <h3>${data.summary.successful}</h3>
                    <p>Successful</p>
                </div>
                <div class="stat-card">
                    <h3>${data.summary.failed}</h3>
                    <p>Failed</p>
                </div>
                <div class="stat-card">
                    <h3>${data.summary.total_time}</h3>
                    <p>Total Time</p>
                </div>
            </div>
            <div class="batch-details">
                <h4>Processing Details</h4>
                <div class="details-table">
                    ${data.details.map(detail => `
                        <div class="detail-row">
                            <span class="stock-symbol">${detail.stock.symbol}</span>
                            <span class="stock-name">${detail.stock.name}</span>
                            <span class="status-badge ${detail.status === 'success' ? 'success' : 'error'}">${detail.status}</span>
                            <span class="processing-time">${detail.processing_time || 'N/A'}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

function runAnalysis() {
    showGenerateModal();
}

function showAddPromptModal() {
    openPromptModal();
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl+S to save
    if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        if (currentPost) {
            saveCurrentPost();
        }
    }
    
    // Escape to close modal
    if (e.key === 'Escape') {
        if (elements.generateModal.style.display === 'block') {
            hideGenerateModal();
        }
    }
});