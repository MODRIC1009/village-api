import pandas as pd

df = pd.read_excel('dataset/Rdir_2011_23_MADHYA_PRADESH.xls', engine='xlrd', header=None)

# Rename columns manually based on what we saw
df.columns = ['MDDS STC', 'MDDS DTC', 'MDDS Sub_DT', 'MDDS PLCN', 'Area Name', 'extra']

# Skip rows where MDDS PLCN is not a valid village code
df = df[pd.to_numeric(df['MDDS PLCN'], errors='coerce') > 0]
df = df.dropna(subset=['Area Name'])

print(f"✅ MP rows found: {len(df)}")
print(df.head(3).to_string())