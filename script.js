document.addEventListener('DOMContentLoaded', () => {

    // --- Hardcoded Data ---
    const DEPARTMENTS = ["Engineering", "Sales", "Marketing", "HR", "Design"];
    const ROLES = ["Software Engineer", "Account Executive", "Content Strategist", "HR Generalist", "UX Designer", "Product Manager", "Sales Director", "Recruiter"];
    const STATUSES = ["Active", "On Leave", "Terminated"];
    
    // Generate 20 fake employees
    const rawNames = [
        "Alice Smith", "Bob Johnson", "Charlie Davis", "Diana Evans", 
        "Evan Wright", "Fiona Clark", "George Hill", "Hannah Moore", 
        "Ian Scott", "Julia Adams", "Kevin Baker", "Laura Nelson", 
        "Mike Carter", "Nina Perez", "Oscar Roberts", "Paula Turner", 
        "Quinn Phillips", "Rachel Campbell", "Steve Parker", "Tina Murphy"
    ];
    
    let employees = rawNames.map((name, index) => {
        const dept = DEPARTMENTS[index % DEPARTMENTS.length];
        const status = index === 5 || index === 12 ? "On Leave" : (index === 18 ? "Terminated" : "Active");
        const baseSalary = 50000 + (Math.floor(Math.random() * 60) * 1000); // 50k - 110k
        const bonus = status === 'Active' ? Math.floor(Math.random() * 5000) : 0;
        const deduction = Math.floor(baseSalary * 0.15); // Simple 15% deduction
        
        // Generate fake YTD attendance
        const totalDays = 200;
        const leaveDays = status === 'On Leave' ? 30 : Math.floor(Math.random() * 10);
        const absentDays = Math.floor(Math.random() * 5);
        const presentDays = totalDays - leaveDays - absentDays;

        return {
            id: index + 1,
            name: name,
            dept: dept,
            role: ROLES[index % ROLES.length],
            status: status,
            joinDate: `202${Math.floor(Math.random()*4)+2}-0${Math.floor(Math.random()*9)+1}-1${Math.floor(Math.random()*8)+1}`,
            email: name.toLowerCase().replace(' ', '.') + "@nexushr.com",
            phone: `(555) ${Math.floor(Math.random()*900)+100}-${Math.floor(Math.random()*9000)+1000}`,
            baseSalary: baseSalary,
            bonus: bonus,
            deduction: deduction,
            netPay: baseSalary + bonus - deduction,
            attendance: { present: presentDays, absent: absentDays, leave: leaveDays }
        };
    });

    // --- DOM Elements ---
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('sidebar');

    // Dashboard
    const statTotal = document.getElementById('stat-total');
    const deptChartContainer = document.getElementById('deptChartContainer');

    // Employees
    const empTableBody = document.getElementById('empTableBody');
    const empSearch = document.getElementById('empSearch');
    const deptFilter = document.getElementById('deptFilter');
    const statusFilter = document.getElementById('statusFilter');
    const thSorts = document.querySelectorAll('th[data-sort]');
    let currentSortColumn = 'name';
    let sortAscending = true;

    // Drawer
    const drawerOverlay = document.getElementById('drawerOverlay');
    const empDrawer = document.getElementById('empDrawer');
    const closeDrawerBtn = document.getElementById('closeDrawer');

    // Attendance & Payroll
    const attHeaderRow = document.getElementById('attHeaderRow');
    const attTableBody = document.getElementById('attTableBody');
    const payrollTableBody = document.getElementById('payrollTableBody');

    // --- Formatters ---
    const formatCurrency = (num) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(num);

    // --- Navigation ---
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            
            const targetView = item.getAttribute('data-view');
            views.forEach(v => v.classList.remove('active'));
            document.getElementById(`view-${targetView}`).classList.add('active');

            // Close mobile menu on click
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('mobile-open');
            }
        });
    });

    mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
    });

    // --- 1. Dashboard View ---
    const renderDashboard = () => {
        statTotal.textContent = employees.length;

        // Calculate Dept counts
        const deptCounts = {};
        DEPARTMENTS.forEach(d => deptCounts[d] = 0);
        employees.forEach(e => {
            if (deptCounts[e.dept] !== undefined) deptCounts[e.dept]++;
        });

        // Generate SVG Bar Chart dynamically
        const maxCount = Math.max(...Object.values(deptCounts)) || 1;
        const svgW = 600;
        const svgH = 250;
        const chartH = 200;
        const barW = 40;
        const spacing = svgW / DEPARTMENTS.length;

        let svgHtml = `<svg class="svg-chart" viewBox="0 0 ${svgW} ${svgH}">`;
        
        DEPARTMENTS.forEach((dept, index) => {
            const count = deptCounts[dept];
            const h = (count / maxCount) * chartH;
            const x = (index * spacing) + (spacing / 2) - (barW / 2);
            const y = chartH - h;

            // Bar
            svgHtml += `<rect class="bar" x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" />`;
            // Value text
            svgHtml += `<text class="bar-val" x="${x + barW/2}" y="${y - 8}">${count}</text>`;
            // Label text
            svgHtml += `<text class="bar-text" x="${x + barW/2}" y="${chartH + 24}">${dept}</text>`;
        });

        // Base line
        svgHtml += `<line x1="0" y1="${chartH}" x2="${svgW}" y2="${chartH}" stroke="#E2E8F0" stroke-width="2" />`;
        svgHtml += `</svg>`;

        deptChartContainer.innerHTML = svgHtml;
    };

    // --- 2. Employees View ---
    const renderEmployees = () => {
        const searchVal = empSearch.value.toLowerCase();
        const deptVal = deptFilter.value;
        const statusVal = statusFilter.value;

        // Filter
        let filtered = employees.filter(e => {
            const matchSearch = e.name.toLowerCase().includes(searchVal) || e.role.toLowerCase().includes(searchVal);
            const matchDept = deptVal === 'All' || e.dept === deptVal;
            const matchStatus = statusVal === 'All' || e.status === statusVal;
            return matchSearch && matchDept && matchStatus;
        });

        // Sort
        filtered.sort((a, b) => {
            let valA = a[currentSortColumn];
            let valB = b[currentSortColumn];
            
            if (valA < valB) return sortAscending ? -1 : 1;
            if (valA > valB) return sortAscending ? 1 : -1;
            return 0;
        });

        empTableBody.innerHTML = '';
        filtered.forEach(e => {
            const tr = document.createElement('tr');
            const statusClass = e.status.replace(' ', '-');
            tr.innerHTML = `
                <td><strong>${e.name}</strong></td>
                <td>${e.dept}</td>
                <td>${e.role}</td>
                <td><span class="badge status-${statusClass}">${e.status}</span></td>
                <td>${e.joinDate}</td>
            `;
            // Row Click to open Drawer
            tr.addEventListener('click', () => openEmployeeDrawer(e));
            empTableBody.appendChild(tr);
        });
    };

    // Sorting Listeners
    thSorts.forEach(th => {
        th.addEventListener('click', () => {
            const col = th.getAttribute('data-sort');
            if (currentSortColumn === col) {
                sortAscending = !sortAscending;
            } else {
                currentSortColumn = col;
                sortAscending = true;
            }
            // Update UI arrows
            thSorts.forEach(t => t.querySelector('span').textContent = '↕');
            th.querySelector('span').textContent = sortAscending ? '↑' : '↓';
            
            renderEmployees();
        });
    });

    empSearch.addEventListener('input', renderEmployees);
    deptFilter.addEventListener('change', renderEmployees);
    statusFilter.addEventListener('change', renderEmployees);

    // --- Drawer Logic ---
    const openEmployeeDrawer = (emp) => {
        document.getElementById('drwName').textContent = emp.name;
        document.getElementById('drwAvatar').textContent = emp.name.split(' ').map(n=>n[0]).join('');
        document.getElementById('drwRole').textContent = emp.role;
        document.getElementById('drwDept').textContent = emp.dept;
        
        const statBadge = document.getElementById('drwStatus');
        statBadge.textContent = emp.status;
        statBadge.className = `badge mt-2 status-${emp.status.replace(' ', '-')}`;

        document.getElementById('drwEmail').textContent = emp.email;
        document.getElementById('drwPhone').textContent = emp.phone;
        document.getElementById('drwJoin').textContent = emp.joinDate;

        document.getElementById('drwP').textContent = emp.attendance.present;
        document.getElementById('drwL').textContent = emp.attendance.leave;
        document.getElementById('drwA').textContent = emp.attendance.absent;

        drawerOverlay.classList.add('active');
        empDrawer.classList.add('active');
    };

    const closeDrawer = () => {
        drawerOverlay.classList.remove('active');
        empDrawer.classList.remove('active');
    };

    closeDrawerBtn.addEventListener('click', closeDrawer);
    drawerOverlay.addEventListener('click', closeDrawer);


    // --- 3. Attendance View ---
    const renderAttendance = () => {
        const daysInMonth = 31;
        
        // Generate Header
        let thHtml = '<th>Employee</th>';
        for (let i = 1; i <= daysInMonth; i++) {
            thHtml += `<th>${i}</th>`;
        }
        attHeaderRow.innerHTML = thHtml;

        // Generate Rows
        attTableBody.innerHTML = '';
        employees.forEach(emp => {
            let trHtml = `<td><strong>${emp.name}</strong></td>`;
            for (let i = 1; i <= daysInMonth; i++) {
                // Generate fake statuses: mostly P, some A, L if status is On Leave
                let status = 'P';
                let colorClass = 'bg-green';
                
                if (emp.status === 'On Leave') {
                    status = 'L'; colorClass = 'bg-yellow';
                } else if (emp.status === 'Terminated') {
                    status = '-'; colorClass = '';
                } else {
                    const rand = Math.random();
                    if (rand > 0.95) { status = 'A'; colorClass = 'bg-red'; }
                    else if (rand > 0.90) { status = 'L'; colorClass = 'bg-yellow'; }
                }

                trHtml += `<td><span class="cell-badge ${colorClass}">${status}</span></td>`;
            }
            const tr = document.createElement('tr');
            tr.innerHTML = trHtml;
            attTableBody.appendChild(tr);
        });
    };

    // --- 4. Payroll View ---
    const renderPayroll = () => {
        payrollTableBody.innerHTML = '';
        employees.forEach(e => {
            const tr = document.createElement('tr');
            // The request asks for JS calculation, though we pre-calculated it in the mock, we can recalculate it here
            const calculatedNetPay = e.baseSalary + e.bonus - e.deduction;
            
            tr.innerHTML = `
                <td><strong>${e.name}</strong></td>
                <td>${e.dept}</td>
                <td>${formatCurrency(e.baseSalary)}</td>
                <td class="text-green">+${formatCurrency(e.bonus)}</td>
                <td class="text-red">-${formatCurrency(e.deduction)}</td>
                <td><strong>${formatCurrency(calculatedNetPay)}</strong></td>
            `;
            payrollTableBody.appendChild(tr);
        });
    };

    // --- Initialization ---
    renderDashboard();
    renderEmployees();
    renderAttendance();
    renderPayroll();

});