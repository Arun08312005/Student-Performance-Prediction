import pandas as pd
import joblib
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score, mean_squared_error
import json

# Load dataset
df = pd.read_csv("por2.csv")
print(f"Dataset loaded: {df.shape[0]} rows, {df.shape[1]} columns")

# Preprocessing
def preprocess_data(df):
    df_processed = df.copy()
    
    # Handle categorical variables
    categorical_cols = ['school', 'sex', 'address', 'famsize', 'Pstatus', 
                       'Mjob', 'Fjob', 'reason', 'guardian', 'schoolsup',
                       'famsup', 'paid', 'activities', 'nursery', 'higher',
                       'internet', 'romantic']
    
    le_dict = {}
    for col in categorical_cols:
        le = LabelEncoder()
        df_processed[col] = le.fit_transform(df_processed[col].astype(str))
        le_dict[col] = {label: int(enc) for enc, label in enumerate(le.classes_)}
    
    # Save encoders
    with open('encoders.json', 'w') as f:
        json.dump(le_dict, f)
    
    return df_processed

# Process data
df_processed = preprocess_data(df)
print("Data preprocessing completed")

# Features and target
X = df_processed.drop("G3", axis=1)
y = df_processed["G3"]

# Save feature names
feature_names = list(X.columns)
with open('feature_names.json', 'w') as f:
    json.dump(feature_names, f)

print(f"Features: {feature_names}")
print(f"Target: G3 (range: {y.min()} to {y.max()})")

# Train-test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)
print(f"Training set: {X_train.shape[0]} samples")
print(f"Test set: {X_test.shape[0]} samples")

# Scaling
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)
print("Feature scaling completed")

# Train model with optimized parameters
model = RandomForestRegressor(
    n_estimators=300,
    max_depth=15,
    min_samples_split=5,
    min_samples_leaf=2,
    max_features='sqrt',
    random_state=42,
    n_jobs=-1
)
model.fit(X_train_scaled, y_train)
print("Model training completed")

# Evaluate
y_pred = model.predict(X_test_scaled)
mae = mean_absolute_error(y_test, y_pred)
mse = mean_squared_error(y_test, y_pred)
rmse = np.sqrt(mse)
r2 = r2_score(y_test, y_pred)

print("\n" + "="*50)
print("MODEL EVALUATION RESULTS")
print("="*50)
print(f"✅ Model trained successfully!")
print(f"📊 Mean Absolute Error (MAE): {mae:.2f}")
print(f"📈 R² Score: {r2:.3f}")
print(f"📉 Root Mean Squared Error (RMSE): {rmse:.2f}")

# Calculate accuracy percentage (based on MAE relative to grade range)
grade_range = 20  # Grades are 0-20
accuracy = (1 - (mae / grade_range)) * 100
print(f"🎯 Approximate Accuracy: {accuracy:.1f}%")

# Save model & scaler
joblib.dump(model, "model.pkl")
joblib.dump(scaler, "scaler.pkl")

print("\n✅ Model, scaler, and encoders saved successfully")
print(f"📁 Model saved as: model.pkl")
print(f"📁 Scaler saved as: scaler.pkl")
print(f"📁 Feature names saved as: feature_names.json")
print(f"📁 Encoders saved as: encoders.json")

# Print feature importance
print("\n" + "="*50)
print("TOP 10 FEATURE IMPORTANCES")
print("="*50)
feature_importance = dict(zip(feature_names, model.feature_importances_))
top_features = sorted(feature_importance.items(), key=lambda x: x[1], reverse=True)[:10]

for feature, importance in top_features:
    print(f"{feature}: {importance:.3f}")