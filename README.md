# 💻 Laptop Price Predictor

A Machine Learning powered web app that predicts the price of a laptop based on its specifications. Built using Python, Scikit-learn, and Streamlit.

---

## 🚀 Live Demo

👉 https://subhit-coder-laptop-price-prediction-app-ejyexo.streamlit.app/

---

## 📌 Features

* 🔍 Predict laptop price instantly
* 💻 Supports multiple brands and configurations
* 📊 Uses trained ML pipeline model
* 🎯 Clean and interactive UI with Streamlit
* ⚡ Fast and accurate predictions

---

## 🧠 Machine Learning

* Algorithm Used: Regression Model
* Pipeline: Data Preprocessing + Model
* Features Used:

  * Brand
  * Type
  * RAM
  * Weight
  * Touchscreen
  * IPS Display
  * Screen Size & Resolution (PPI)
  * CPU
  * HDD / SSD
  * GPU
  * Operating System

---

## 🛠️ Tech Stack

* Python 🐍
* Pandas
* NumPy
* Scikit-learn
* Streamlit

---

## 📂 Project Structure

```
laptop-price-predictor/
│
├── app.py              # Streamlit App
├── pipe.pkl           # Trained ML model
├── df.csv             # Dataset
├── README.md          # Project Documentation
```

---

## ⚙️ Installation & Setup

1️⃣ Clone the repository

```
git clone https://github.com/your-username/laptop-price-predictor.git
cd laptop-price-predictor
```

2️⃣ Install dependencies

```
pip install -r requirements.txt
```

3️⃣ Run the app

```
streamlit run app.py
```

---

## 📸 Screenshots
<img width="1758" height="836" alt="Screenshot 2026-03-24 231513" src="https://github.com/user-attachments/assets/060ca05f-d4b5-4ce2-9293-c7cdb0e2ca2c" />





**Subhit Singh**

* 💼 LinkedIn: www.linkedin.com/in/subhit-singh-225b71328
* 💻 GitHub: https://github.com/subhit-coder

---


## LaptopIQ React app (no Streamlit)

The frontend is React + TypeScript; FastAPI reuses the checked-in `pipe.pkl`
and `df.csv`. Only load model artifacts you trust. The estimate is in INR.
Comparables come from the saved dataset and are not live retail offers. The
new app has no shopping API keys and makes no third-party requests. The legacy
Streamlit entry point above has not been changed.

### Run locally

Requires Node 20.19+ or 22.12+ and Python 3.11+.

```sh
python -m venv .venv
# Activate .venv, or use its Python executable below.
python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build
python -m uvicorn backend.main:app --port 8000
```

Open http://127.0.0.1:8000. For frontend hot reload, start FastAPI as above,
then run `npm --prefix frontend run dev` and open the URL Vite prints.

### Verify

With FastAPI running, run `python backend/smoke_test.py`. This checks options,
real model inference, dataset comparables, and rejection of invalid inputs.
To deploy as one service, build the frontend first, install the Python
requirements, and run Uvicorn with `--host 0.0.0.0 --port "$PORT"`.
