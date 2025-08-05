class BudgetingSimulation {
  constructor() {
    this.currentDay = 1;
    this.maxDays = 10;
    this.dailyIncomes = [];
    this.dailyBudgets = [];
    this.currentDayIncome = 0;
    this.currentBudget = {};
    this.dailyChart = null;
    this.summaryChart = null;

    this.updateDebounceTimeout = null;
    this.chartUpdateTimeout = null;

    this.categories = [
      {id: 'food', name: 'Food', icon: '🍜', color: '#FF6384'},
      {id: 'transport', name: 'Transport', icon: '🚌', color: '#36A2EB'},
      {id: 'utilities', name: 'Utilities', icon: '💡', color: '#FFCE56'},
      {id: 'savings', name: 'Savings', icon: '🏦', color: '#4BC0C0'},
      {id: 'emergency', name: 'Emergency Fund', icon: '🆘', color: '#9966FF'}, {
        id: 'entertainment',
        name: 'Entertainment',
        icon: '🎮',
        color: '#FF9F40'
      },
      {id: 'health', name: 'Health', icon: '🏥', color: '#FF6B6B'},
      {id: 'miscellaneous', name: 'Miscellaneous', icon: '📦', color: '#C9CBCF'}
    ];

    this.incomeSources = [
      {range: [150, 200], source: 'Daily allowance'},
      {range: [250, 300], source: 'Allowance + tutorial earnings'},
      {range: [180, 250], source: 'Part-time work earnings'},
      {range: [300, 400], source: 'Allowance + freelance work'},
      {range: [160, 220], source: 'Family support'},
      {range: [200, 280], source: 'Weekend job + allowance'},
      {range: [150, 180], source: 'Scholarship allowance'},
      {range: [350, 400], source: 'Good sales day (small business)'}
    ];

    this.init();
  }

  init() {
    this.loadSavedData();
    this.setupEventListeners();
    this.showCurrentScreen();
    this.updateProgressIndicator();
  }

  saveData() {
    const data = {
      currentDay: this.currentDay,
      dailyIncomes: this.dailyIncomes,
      dailyBudgets: this.dailyBudgets,
      timestamp: Date.now()
    };

    try {
      window.budgetSimulationData = data;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('budgetingSimulation', JSON.stringify(data));
      }
    } catch (error) {
      console.warn('Could not save data:', error);
    }
  }

  loadSavedData() {
    try {
      let data = window.budgetSimulationData;

      if (!data && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('budgetingSimulation');
        if (saved) {
          data = JSON.parse(saved);
        }
      }

      if (data) {
        this.currentDay = data.currentDay || 1;
        this.dailyIncomes = data.dailyIncomes || [];
        this.dailyBudgets = data.dailyBudgets || [];
      }
    } catch (error) {
      console.warn('Could not load saved data:', error);
      this.resetSimulation();
    }
  }

  resetSimulation() {
    this.currentDay = 1;
    this.dailyIncomes = [];
    this.dailyBudgets = [];

    try {
      delete window.budgetSimulationData;
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('budgetingSimulation');
      }
    } catch (error) {
      console.warn('Could not clear saved data:', error);
    }
  }

  setupEventListeners() {
    document.getElementById('start-simulation')
        ?.addEventListener('click', () => {
          this.startNewDay();
        });

    document.getElementById('reset-button')?.addEventListener('click', () => {
      this.showResetModal();
    });

    document.getElementById('cancel-reset')?.addEventListener('click', () => {
      this.hideResetModal();
    });

    document.getElementById('confirm-reset')?.addEventListener('click', () => {
      this.confirmReset();
    });

    document.getElementById('reset-modal')?.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-overlay')) {
        this.hideResetModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.hideResetModal();
      }
    });

    document.getElementById('submit-budget')?.addEventListener('click', () => {
      this.submitDailyBudget();
    });

    document.getElementById('continue-next-day')
        ?.addEventListener('click', () => {
          this.continueToNextDay();
        });

    document.getElementById('save-final-reflection')
        ?.addEventListener('click', () => {
          this.saveFinalReflection();
        });

    document.getElementById('export-data')?.addEventListener('click', () => {
      this.exportData();
    });

    document.getElementById('restart-simulation')
        ?.addEventListener('click', () => {
          this.showResetModal();
        });
  }

  showResetModal() {
    const modal = document.getElementById('reset-modal');
    if (modal) {
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  }

  hideResetModal() {
    const modal = document.getElementById('reset-modal');
    if (modal) {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
    }
  }

  confirmReset() {
    this.resetSimulation();
    this.hideResetModal();
    this.showScreen('welcome-screen');
    this.updateProgressIndicator();
    this.showResetSuccessMessage();
  }

  showResetSuccessMessage() {
    const message = document.createElement('div');
    message.className = 'reset-success-message';
    message.innerHTML = `
            <div class="success-content">
                ✅ Simulation reset successfully!<br>
                Ready to start your new financial journey?
            </div>
        `;

    message.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #4CAF50, #45a049);
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(76, 175, 80, 0.3);
            z-index: 1001;
            animation: slideInRight 0.5s ease;
            max-width: 300px;
        `;

    document.body.appendChild(message);

    setTimeout(() => {
      if (message.parentNode) {
        message.style.animation = 'slideOutRight 0.5s ease';
        setTimeout(() => {
          if (message.parentNode) {
            message.parentNode.removeChild(message);
          }
        }, 500);
      }
    }, 3000);
  }

  showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
      screen.classList.add('hidden');
    });

    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
      targetScreen.classList.remove('hidden');
    }
  }

  showCurrentScreen() {
    if (this.currentDay === 1 && this.dailyBudgets.length === 0) {
      this.showScreen('welcome-screen');
    } else if (
        this.currentDay <= this.maxDays &&
        this.currentDay > this.dailyBudgets.length) {
      this.showScreen('simulation-screen');
      if (this.dailyIncomes[this.currentDay - 1]) {
        this.loadDayData();
      } else {
        this.startNewDay();
      }
    } else if (this.currentDay > this.maxDays) {
      this.showScreen('summary-screen');
      this.showFinalSummary();
    } else {
      this.showScreen('simulation-screen');
      this.loadDayData();
    }
  }

  updateProgressIndicator() {
    const indicator = document.getElementById('current-day');
    if (indicator) {
      if (this.currentDay > this.maxDays) {
        indicator.textContent = '✅ Simulation Complete!';
      } else {
        indicator.textContent = `Day ${this.currentDay}`;
      }
    }
  }

  generateDailyIncome() {
    const randomSource = this.incomeSources[Math.floor(
        Math.random() * this.incomeSources.length)];
    const [min, max] = randomSource.range;
    const income = Math.floor(Math.random() * (max - min + 1)) + min;
    return {amount: income, source: randomSource.source};
  }

  startNewDay() {
    if (this.currentDay > this.maxDays) {
      this.showScreen('summary-screen');
      this.showFinalSummary();
      return;
    }

    const dayIncome = this.generateDailyIncome();
    this.currentDayIncome = dayIncome.amount;
    this.dailyIncomes[this.currentDay - 1] = dayIncome;

    this.currentBudget = {};
    this.categories.forEach(cat => {
      this.currentBudget[cat.id] = 0;
    });

    this.showScreen('simulation-screen');
    this.updateIncomeDisplay();
    this.renderCategoryInputs();
    this.updateRemainingBalance();
    this.updateSubmitButton();
    this.initializeDailyChart();
    this.saveData();
  }

  loadDayData() {
    if (this.dailyIncomes[this.currentDay - 1]) {
      this.currentDayIncome = this.dailyIncomes[this.currentDay - 1].amount;
      this.updateIncomeDisplay();
    }

    if (this.dailyBudgets[this.currentDay - 1]) {
      this.currentBudget = {...this.dailyBudgets[this.currentDay - 1]};
    } else {
      this.currentBudget = {};
      this.categories.forEach(cat => {
        this.currentBudget[cat.id] = 0;
      });
    }

    this.renderCategoryInputs();
    this.updateRemainingBalance();
    this.updateSubmitButton();
    this.initializeDailyChart();
  }

  updateIncomeDisplay() {
    const incomeElement = document.getElementById('daily-income');
    const sourceElement = document.getElementById('income-source');

    if (incomeElement) {
      incomeElement.textContent = this.currentDayIncome;
    }

    if (sourceElement) {
      const incomeSource =
          this.dailyIncomes[this.currentDay - 1]?.source || 'Daily earnings';
      sourceElement.textContent = incomeSource;
    }
  }

  renderCategoryInputs() {
    const container = document.getElementById('categories-container');
    if (!container) return;

    container.innerHTML = '';

    const fragment = document.createDocumentFragment();

    this.categories.forEach(category => {
      const card = this.createCategoryCard(category);
      fragment.appendChild(card);
    });

    container.appendChild(fragment);
  }

  createCategoryCard(category) {
    const card = document.createElement('div');
    card.className = 'category-card';
    card.setAttribute('data-category', category.id);

    const currentAmount = this.currentBudget[category.id] || 0;
    const percentage = this.currentDayIncome > 0 ?
        Math.round((currentAmount / this.currentDayIncome) * 100) :
        0;

    card.innerHTML = `
            <div class="category-header">
                <span class="category-icon">${category.icon}</span>
                <h4>${category.name}</h4>
            </div>
            <div class="input-group">
                <span class="currency">₱</span>
                <input 
                    type="number" 
                    class="category-input" 
                    id="${category.id}" 
                    min="0" 
                    max="${this.currentDayIncome}"
                    value="${currentAmount}"
                    placeholder="0"
                >
            </div>
            <div class="percentage">${percentage}%</div>
        `;

    const input = card.querySelector('.category-input');
    input.addEventListener('input', (e) => {
      this.debouncedUpdateBudget(category.id, e.target.value);
    });

    return card;
  }

  debouncedUpdateBudget(categoryId, value) {
    clearTimeout(this.updateDebounceTimeout);

    this.updateDebounceTimeout = setTimeout(() => {
      this.updateBudgetFromInput(categoryId, value);
    }, 150);
  }

  updateBudgetFromInput(categoryId, value) {
    const amount = parseInt(value) || 0;
    const maxAmount = this.currentDayIncome;
    const clampedAmount = Math.min(Math.max(amount, 0), maxAmount);

    this.currentBudget[categoryId] = clampedAmount;

    const input = document.getElementById(categoryId);
    if (input && input.value !== clampedAmount.toString()) {
      input.value = clampedAmount;
    }

    this.updateCategoryPercentage(categoryId, clampedAmount);
    this.updateRemainingBalance();
    this.updateSubmitButton();
    this.debouncedChartUpdate();
  }

  updateCategoryPercentage(categoryId, amount) {
    const card = document.querySelector(`[data-category="${categoryId}"]`);
    if (card) {
      const percentageElement = card.querySelector('.percentage');
      const percentage = this.currentDayIncome > 0 ?
          Math.round((amount / this.currentDayIncome) * 100) :
          0;

      if (percentageElement) {
        percentageElement.textContent = `${percentage}%`;
      }
    }
  }

  updateRemainingBalance() {
    const totalSpent = Object.values(this.currentBudget)
                           .reduce((sum, amount) => sum + amount, 0);
    const remaining = this.currentDayIncome - totalSpent;

    const remainingElement = document.getElementById('remaining-balance');
    if (remainingElement) {
      remainingElement.textContent = remaining;

      const parentElement = remainingElement.parentElement;
      parentElement.classList.remove('negative', 'positive');
      if (remaining < 0) {
        parentElement.classList.add('negative');
      } else if (remaining === 0) {
        parentElement.classList.add('positive');
      }
    }
  }

  updateSubmitButton() {
    const totalSpent = Object.values(this.currentBudget)
                           .reduce((sum, amount) => sum + amount, 0);
    const remaining = this.currentDayIncome - totalSpent;
    const submitButton = document.getElementById('submit-budget');

    if (submitButton) {
      if (remaining === 0 && totalSpent > 0) {
        submitButton.disabled = false;
        submitButton.textContent = 'Submit Today\'s Budget';
      } else if (remaining < 0) {
        submitButton.disabled = true;
        submitButton.textContent = `Over Budget by ₱${Math.abs(remaining)}`;
      } else {
        submitButton.disabled = true;
        submitButton.textContent = `Allocate Remaining ₱${remaining}`;
      }
    }
  }

  debouncedChartUpdate() {
    clearTimeout(this.chartUpdateTimeout);

    this.chartUpdateTimeout = setTimeout(() => {
      this.updateDailyChart();
    }, 200);
  }

  initializeDailyChart() {
    const ctx = document.getElementById('daily-chart');
    if (!ctx) return;

    if (this.dailyChart) {
      this.dailyChart.destroy();
    }

    this.dailyChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: this.categories.map(cat => cat.name),
        datasets: [{
          data: this.categories.map(cat => this.currentBudget[cat.id] || 0),
          backgroundColor: this.categories.map(cat => cat.color),
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {padding: 10, usePointStyle: true, font: {size: 11}}
          }
        },
        animation: {duration: 300}
      }
    });
  }

  updateDailyChart() {
    if (this.dailyChart) {
      this.dailyChart.data.datasets[0].data =
          this.categories.map(cat => this.currentBudget[cat.id] || 0);
      this.dailyChart.update('none');
    }
  }

  submitDailyBudget() {
    this.dailyBudgets[this.currentDay - 1] = {...this.currentBudget};
    this.saveData();

    this.showScreen('feedback-screen');
    this.showDailyFeedback();
  }

  continueToNextDay() {
    this.currentDay++;
    this.updateProgressIndicator();
    this.saveData();

    if (this.currentDay <= this.maxDays) {
      this.startNewDay();
    } else {
      this.showScreen('summary-screen');
      this.showFinalSummary();
    }
  }

  showDailyFeedback() {
    const feedbackContainer = document.getElementById('auto-feedback');
    const dayElement = document.getElementById('feedback-day');
    const incomeElement = document.getElementById('day-income');
    const spentElement = document.getElementById('day-spent');
    const savedElement = document.getElementById('day-saved');

    if (dayElement) dayElement.textContent = this.currentDay;

    const budget = this.dailyBudgets[this.currentDay - 1];
    const income = this.currentDayIncome;
    const totalSpent =
        Object.values(budget).reduce((sum, amount) => sum + amount, 0);
    const saved = budget.savings || 0;

    if (incomeElement) incomeElement.textContent = income;
    if (spentElement) spentElement.textContent = totalSpent;
    if (savedElement) savedElement.textContent = saved;

    if (feedbackContainer) {
      const feedback = this.generateFeedback(budget, income);
      feedbackContainer.innerHTML =
          `
                <h3>Today's Financial Insights</h3>
                ${
              feedback
                  .map(item => `
                    <div class="feedback-item feedback-${item.type}">
                        <strong>${item.title}</strong><br>
                        ${item.message}
                    </div>
                `).join('')}
            `;
    }
  }

  generateFeedback(budget, income) {
    const feedback = [];
    const savingsPercent = ((budget.savings || 0) / income) * 100;
    const emergencyPercent = ((budget.emergency || 0) / income) * 100;
    const entertainmentPercent = ((budget.entertainment || 0) / income) * 100;
    const healthPercent = ((budget.health || 0) / income) * 100;
    const foodPercent = ((budget.food || 0) / income) * 100;

    if (savingsPercent < 5) {
      feedback.push({
        type: 'warning',
        title: '💰 Savings Alert',
        message:
            'Consider saving at least 5-10% of your income for future goals and financial security.'
      });
    } else if (savingsPercent >= 10) {
      feedback.push({
        type: 'success',
        title: '🎉 Great Savings Habit!',
        message: `You saved ${
            savingsPercent.toFixed(
                1)}% of your income. This is excellent for building long-term wealth!`
      });
    }

    if (emergencyPercent === 0) {
      feedback.push({
        type: 'warning',
        title: '🆘 Emergency Preparedness',
        message:
            'Life is unpredictable! Even ₱10-20 for emergencies can help you handle unexpected situations.'
      });
    } else {
      feedback.push({
        type: 'success',
        title: '🛡️ Emergency Ready',
        message:
            'Good job preparing for unexpected expenses! This shows financial maturity.'
      });
    }

    if (entertainmentPercent > 30) {
      feedback.push({
        type: 'info',
        title: '🎮 Entertainment Spending',
        message:
            'You spent a lot on entertainment today. Balance is key - make sure your needs are covered first!'
      });
    } else if (entertainmentPercent > 0 && entertainmentPercent <= 15) {
      feedback.push({
        type: 'success',
        title: '✨ Balanced Fun',
        message:
            'You found a good balance between enjoying life and being responsible with money!'
      });
    }

    if (healthPercent === 0) {
      feedback.push({
        type: 'info',
        title: '🏥 Health Investment',
        message:
            'Remember that investing in your health (even basic items) is investing in your future productivity!'
      });
    }

    if (foodPercent > 40) {
      feedback.push({
        type: 'info',
        title: '🍜 Food Spending',
        message:
            'Food took a big portion of your budget. Consider meal planning or cooking at home to save money.'
      });
    }

    const necessities = (budget.food || 0) + (budget.transport || 0) +
        (budget.utilities || 0) + (budget.health || 0);
    const necessitiesPercent = (necessities / income) * 100;

    if (necessitiesPercent < 60) {
      feedback.push({
        type: 'success',
        title: '⚖️ Financial Balance',
        message:
            'You maintained good balance between needs and wants. This sustainable approach will serve you well!'
      });
    }

    return feedback;
  }

  showFinalSummary() {
    this.calculateTotalStats();
    this.createSummaryChart();
    this.loadTempReflection();
  }

  calculateTotalStats() {
    const totalIncome =
        this.dailyIncomes.reduce((sum, day) => sum + (day?.amount || 0), 0);
    const totalsByCategory = {};

    this.categories.forEach(cat => {
      totalsByCategory[cat.id] = this.dailyBudgets.reduce(
          (sum, budget) => sum + (budget?.[cat.id] || 0), 0);
    });

    const totalSpent = Object.values(totalsByCategory)
                           .reduce((sum, amount) => sum + amount, 0);
    const totalSaved = totalsByCategory.savings || 0;
    const totalEmergency = totalsByCategory.emergency || 0;

    const elements = {
      'total-income': totalIncome,
      'total-spent': totalSpent,
      'total-saved': totalSaved,
      'total-emergency': totalEmergency
    };

    Object.entries(elements).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    });

    return {
      totalIncome,
      totalsByCategory,
      totalSpent,
      totalSaved,
      totalEmergency
    };
  }

  createSummaryChart() {
    const ctx = document.getElementById('summary-chart');
    if (!ctx) return;

    if (this.summaryChart) {
      this.summaryChart.destroy();
    }

    const {totalsByCategory} = this.calculateTotalStats();

    // Filter out categories with zero spending for cleaner pie chart
    const chartData = this.categories
                          .map(cat => ({
                                 name: cat.name,
                                 value: totalsByCategory[cat.id] || 0,
                                 color: cat.color
                               }))
                          .filter(item => item.value > 0);

    this.summaryChart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: chartData.map(item => item.name),
        datasets: [{
          data: chartData.map(item => item.value),
          backgroundColor: chartData.map(item => item.color),
          borderColor: '#fff',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {padding: 15, usePointStyle: true, font: {size: 12}}
          },
          title: {
            display: true,
            text: '10-Day Spending Breakdown by Category',
            font: {size: 16, weight: 'bold'},
            padding: {bottom: 20}
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const value = context.parsed;
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = ((value / total) * 100).toFixed(1);
                return `${context.label}: ₱${value} (${percentage}%)`;
              }
            }
          }
        }
      }
    });
  }

  saveFinalReflection() {
    const reflectionInputs = document.querySelectorAll('.reflection-input');
    const reflection = {};

    reflectionInputs.forEach(input => {
      const question = input.dataset.question;
      if (question && input.value.trim()) {
        reflection[question] = input.value.trim();
      }
    });

    const finalData = {
      ...this.calculateTotalStats(),
      reflection: reflection,
      completionDate: new Date().toISOString(),
      simulationComplete: true
    };

    try {
      window.budgetSimulationFinalData = finalData;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
            'budgetingSimulationFinal', JSON.stringify(finalData));
      }
      this.clearTempReflection();
    } catch (error) {
      console.warn('Could not save final reflection:', error);
    }

    this.showSuccessMessage('💾 Reflection saved successfully!');
  }

  setupReflectionAutoSave() {
    const reflectionInputs = document.querySelectorAll('.reflection-input');

    reflectionInputs.forEach(input => {
      input.addEventListener('input', this.debounceReflectionSave.bind(this));
    });
  }

  debounceReflectionSave() {
    clearTimeout(this.reflectionSaveTimeout);

    this.reflectionSaveTimeout = setTimeout(() => {
      this.autoSaveReflection();
    }, 1000);
  }

  autoSaveReflection() {
    const reflectionInputs = document.querySelectorAll('.reflection-input');
    const reflectionData = {};

    reflectionInputs.forEach(input => {
      const question = input.dataset.question;
      if (question && input.value.trim()) {
        reflectionData[question] = input.value.trim();
      }
    });

    try {
      window.tempReflectionData = reflectionData;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tempReflection', JSON.stringify(reflectionData));
      }
    } catch (error) {
      console.warn('Could not auto-save reflection:', error);
    }
  }

  loadTempReflection() {
    try {
      let tempData = window.tempReflectionData;

      if (!tempData && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('tempReflection');
        if (saved) {
          tempData = JSON.parse(saved);
        }
      }

      if (tempData) {
        Object.keys(tempData).forEach(question => {
          const input = document.querySelector(`[data-question="${question}"]`);
          if (input) {
            input.value = tempData[question];
          }
        });
      }
    } catch (error) {
      console.warn('Could not load temp reflection:', error);
    }

    setTimeout(() => {
      this.setupReflectionAutoSave();
    }, 100);
  }

  clearTempReflection() {
    try {
      delete window.tempReflectionData;
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('tempReflection');
      }
    } catch (error) {
      console.warn('Could not clear temp reflection:', error);
    }
  }

  exportData() {
    const stats = this.calculateTotalStats();

    const data = {
      simulationComplete: true,
      totalDays: this.maxDays,
      completionDate: new Date().toISOString(),
      dailyData: this.dailyIncomes.map((income, index) => ({
                                         day: index + 1,
                                         income: income,
                                         budget: this.dailyBudgets[index] || {}
                                       })),
      summary: stats,
      reflection: this.getFinalReflectionData()
    };

    this.downloadFile(
        JSON.stringify(data, null, 2),
        `budgeting-simulation-${new Date().toISOString().split('T')[0]}.json`,
        'application/json');

    this.exportCSV(data);

    this.showSuccessMessage('📁 Data exported successfully!');
  }

  exportCSV(data) {
    const csvRows = [];
    csvRows.push([
      'Day', 'Income', 'Income Source', 'Food', 'Transport', 'Utilities',
      'Savings', 'Emergency', 'Entertainment', 'Health', 'Miscellaneous'
    ]);

    data.dailyData.forEach(day => {
      const row = [
        day.day, day.income?.amount || 0, `"${day.income?.source || ''}"`,
        day.budget?.food || 0, day.budget?.transport || 0,
        day.budget?.utilities || 0, day.budget?.savings || 0,
        day.budget?.emergency || 0, day.budget?.entertainment || 0,
        day.budget?.health || 0, day.budget?.miscellaneous || 0
      ];
      csvRows.push(row);
    });

    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    this.downloadFile(
        csvContent,
        `budgeting-simulation-${new Date().toISOString().split('T')[0]}.csv`,
        'text/csv');
  }

  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], {type: mimeType});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  getFinalReflectionData() {
    try {
      let finalData = window.budgetSimulationFinalData;

      if (!finalData && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('budgetingSimulationFinal');
        if (saved) {
          finalData = JSON.parse(saved);
        }
      }

      return finalData?.reflection || {};
    } catch (error) {
      console.warn('Could not get final reflection data:', error);
      return {};
    }
  }

  showSuccessMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #4CAF50, #45a049);
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(76, 175, 80, 0.3);
            z-index: 1001;
            animation: slideInRight 0.5s ease;
            max-width: 300px;
        `;
    messageDiv.textContent = message;

    document.body.appendChild(messageDiv);

    setTimeout(() => {
      if (messageDiv.parentNode) {
        messageDiv.style.animation = 'slideOutRight 0.5s ease';
        setTimeout(() => {
          if (messageDiv.parentNode) {
            messageDiv.parentNode.removeChild(messageDiv);
          }
        }, 500);
      }
    }, 3000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.budgetSimulation = new BudgetingSimulation();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    const submitButton = document.getElementById('submit-budget');
    if (submitButton && !submitButton.disabled &&
        !submitButton.classList.contains('hidden')) {
      e.preventDefault();
      submitButton.click();
      return;
    }

    const continueButton = document.getElementById('continue-next-day');
    if (continueButton && !continueButton.classList.contains('hidden')) {
      e.preventDefault();
      continueButton.click();
      return;
    }

    const saveReflectionButton =
        document.getElementById('save-final-reflection');
    if (saveReflectionButton &&
        !saveReflectionButton.classList.contains('hidden')) {
      e.preventDefault();
      saveReflectionButton.click();
      return;
    }
  }
});

if (typeof performance !== 'undefined' && performance.mark) {
  performance.mark('budgeting-simulation-start');

  window.addEventListener('load', () => {
    performance.mark('budgeting-simulation-loaded');
    performance.measure(
        'budgeting-simulation-load-time', 'budgeting-simulation-start',
        'budgeting-simulation-loaded');
  });
}